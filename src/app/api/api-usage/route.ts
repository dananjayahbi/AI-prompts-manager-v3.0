import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getModelRateLimits, TIME_CONSTANTS } from "@/lib/constants/rateLimits";

// GET - Get usage statistics for all models or a specific model
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const modelId = searchParams.get("modelId");
    const timeframe = searchParams.get("timeframe") || "day"; // "minute", "hour", "day"

    const now = new Date();
    let startTime: Date;

    switch (timeframe) {
      case "minute":
        startTime = new Date(now.getTime() - TIME_CONSTANTS.MINUTE);
        break;
      case "hour":
        startTime = new Date(now.getTime() - TIME_CONSTANTS.HOUR);
        break;
      case "day":
      default:
        startTime = new Date(now.getTime() - TIME_CONSTANTS.DAY);
        break;
    }

    // Query usage data
    const whereClause = {
      timestamp: { gte: startTime },
      ...(modelId && { modelId }),
    };

    const usageRecords = await prisma.aPIUsage.findMany({
      where: whereClause,
      orderBy: { timestamp: "desc" },
    });

    // Group by model
    const usageByModel: Record<string, {
      modelId: string;
      requestCount: number;
      totalTokens: number;
      requests: { timestamp: Date; estimatedTokens: number }[];
    }> = {};

    for (const record of usageRecords) {
      if (!usageByModel[record.modelId]) {
        usageByModel[record.modelId] = {
          modelId: record.modelId,
          requestCount: 0,
          totalTokens: 0,
          requests: [],
        };
      }
      usageByModel[record.modelId].requestCount++;
      usageByModel[record.modelId].totalTokens += record.estimatedTokens;
      usageByModel[record.modelId].requests.push({
        timestamp: record.timestamp,
        estimatedTokens: record.estimatedTokens,
      });
    }

    // Add rate limit info for each model
    const result = Object.values(usageByModel).map((usage) => {
      const limits = getModelRateLimits(usage.modelId);
      const minuteAgo = new Date(now.getTime() - TIME_CONSTANTS.MINUTE);
      const requestsLastMinute = usage.requests.filter(
        (r) => r.timestamp >= minuteAgo
      );
      const tokensLastMinute = requestsLastMinute.reduce(
        (sum, r) => sum + r.estimatedTokens,
        0
      );

      return {
        ...usage,
        limits,
        current: {
          rpm: requestsLastMinute.length,
          tpm: tokensLastMinute,
          rpd: usage.requestCount,
        },
        available:
          requestsLastMinute.length < limits.rpm &&
          tokensLastMinute < limits.tpm &&
          usage.requestCount < limits.rpd,
        percentUsed: {
          rpm:
            limits.rpm === Infinity
              ? 0
              : (requestsLastMinute.length / limits.rpm) * 100,
          tpm:
            limits.tpm === Infinity
              ? 0
              : (tokensLastMinute / limits.tpm) * 100,
          rpd:
            limits.rpd === Infinity
              ? 0
              : (usage.requestCount / limits.rpd) * 100,
        },
      };
    });

    return NextResponse.json({
      usage: result,
      timeframe,
      queryTime: now.toISOString(),
    });
  } catch (error) {
    console.error("Failed to fetch API usage:", error);
    return NextResponse.json(
      { error: "Failed to fetch API usage" },
      { status: 500 }
    );
  }
}

// POST - Record a new API usage
export async function POST(request: NextRequest) {
  try {
    const { modelId, estimatedTokens = 1000 } = await request.json();

    if (!modelId) {
      return NextResponse.json(
        { error: "Model ID is required" },
        { status: 400 }
      );
    }

    const usage = await prisma.aPIUsage.create({
      data: {
        modelId,
        estimatedTokens,
      },
    });

    return NextResponse.json(usage, { status: 201 });
  } catch (error) {
    console.error("Failed to record API usage:", error);
    return NextResponse.json(
      { error: "Failed to record API usage" },
      { status: 500 }
    );
  }
}

// DELETE - Clear old usage records (cleanup)
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const olderThanDays = parseInt(searchParams.get("olderThanDays") || "7");

    const cutoffDate = new Date(
      Date.now() - olderThanDays * TIME_CONSTANTS.DAY
    );

    const deleted = await prisma.aPIUsage.deleteMany({
      where: {
        timestamp: { lt: cutoffDate },
      },
    });

    return NextResponse.json({
      message: `Deleted ${deleted.count} old usage records`,
      deletedCount: deleted.count,
    });
  } catch (error) {
    console.error("Failed to cleanup API usage:", error);
    return NextResponse.json(
      { error: "Failed to cleanup API usage" },
      { status: 500 }
    );
  }
}
