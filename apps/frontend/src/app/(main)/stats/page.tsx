'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BookOpen,
  FileText,
  CheckCircle2,
  TrendingUp,
  BookMarked,
  BarChart,
  CalendarDays,
  Flame,
  Bot,
  Timer,
  CircleCheck,
} from 'lucide-react';
import { getUserStats, type UserStats } from '@/api/manuscripts.api';
import { getAiUsageOverview, type WorkspaceAiUsageOverview } from '@/api/workspace.api';
import MogePageHeader from '@/app/components/MogePageHeader';
import { getAiJobStatusConfig, getAiProviderLabel, getAiTaskLabel } from '@/lib/ai-labels';

export default function StatsPage() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [aiUsage, setAiUsage] = useState<WorkspaceAiUsageOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [writingStats, aiStats] = await Promise.all([getUserStats(), getAiUsageOverview()]);
        setStats(writingStats);
        setAiUsage(aiStats);
      } catch (error) {
        console.error('Failed to load stats:', error);
      } finally {
        setLoading(false);
      }
    };

    void loadStats();
  }, []);

  const formatNumber = (num: number): string => {
    return num.toLocaleString('zh-CN');
  };

  const publishRate = stats?.totalWords
    ? Math.round((stats.publishedWords / stats.totalWords) * 100)
    : 0;
  const aiSuccessRate = aiUsage?.totalCalls
    ? Math.round((aiUsage.successCount / aiUsage.totalCalls) * 100)
    : 0;
  const aiAdoptionRate = aiUsage?.candidateCount
    ? Math.round((aiUsage.appliedCandidateCount / aiUsage.candidateCount) * 100)
    : 0;
  const manuscriptStatusItems = [
    { label: '草稿', value: stats?.draftManuscripts ?? 0 },
    { label: '进行中', value: stats?.inProgressManuscripts ?? 0 },
    { label: '已完结', value: stats?.completedManuscripts ?? 0 },
    { label: '已发布', value: stats?.publishedManuscripts ?? 0 },
    { label: '已放弃', value: stats?.abandonedManuscripts ?? 0 },
  ];
  const monthMaxWords = stats?.monthlyStats ? Math.max(0, ...Object.values(stats.monthlyStats)) : 0;
  const projectMaxWords = stats?.projectContribution.length
    ? Math.max(...stats.projectContribution.map((item) => item.totalWords))
    : 0;

  if (loading) {
    return (
      <div className="mx-auto h-full max-w-6xl overflow-y-auto">
        <div className="space-y-6">
          <MogePageHeader title="统计" description="查看您的写作成果和进度" icon={BarChart} />
          <div className="animate-pulse space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="h-32 rounded-md bg-[var(--moge-input-bg)]" />
              <div className="h-32 rounded-md bg-[var(--moge-input-bg)]" />
              <div className="h-32 rounded-md bg-[var(--moge-input-bg)]" />
              <div className="h-32 rounded-md bg-[var(--moge-input-bg)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="mx-auto h-full max-w-6xl overflow-y-auto">
        <div className="space-y-6">
          <MogePageHeader title="统计" description="查看您的写作成果和进度" icon={BarChart} />
          <Card
            className="border p-10 text-center backdrop-blur-xl"
            style={{
              backgroundColor: 'var(--moge-card-bg)',
              borderColor: 'var(--moge-card-border)',
            }}
          >
            <p className="text-[var(--moge-text-sub)]">暂无统计数据</p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto h-full max-w-6xl overflow-y-auto">
      <div className="space-y-6">
        <MogePageHeader title="统计" description="查看您的写作成果和进度" icon={BarChart} />
        {/* 总体统计卡片 */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* 总字数 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总字数</CardTitle>
              <FileText className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(stats.totalWords)}</div>
              <p className="text-muted-foreground text-xs">
                已发布 {formatNumber(stats.publishedWords)} 字
              </p>
            </CardContent>
          </Card>

          {/* 文稿数量 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">文稿数量</CardTitle>
              <BookOpen className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalManuscripts}</div>
              <p className="text-muted-foreground text-xs">
                {stats.inProgressManuscripts} 部创作中
              </p>
            </CardContent>
          </Card>

          {/* 章节数量 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">章节数量</CardTitle>
              <BookMarked className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalChapters}</div>
              <p className="text-muted-foreground text-xs">{stats.publishedChapters} 章已发布</p>
            </CardContent>
          </Card>

          {/* 发布率 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">发布率</CardTitle>
              <CheckCircle2 className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{publishRate}%</div>
              <p className="text-muted-foreground text-xs">
                章节发布率{' '}
                {stats.totalChapters > 0
                  ? Math.round((stats.publishedChapters / stats.totalChapters) * 100)
                  : 0}
                %
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI 调用</CardTitle>
              <Bot className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(aiUsage?.totalCalls ?? 0)}</div>
              <p className="text-muted-foreground text-xs">
                失败 {formatNumber(aiUsage?.failedCount ?? 0)} 次
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI 成功率</CardTitle>
              <CircleCheck className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{aiSuccessRate}%</div>
              <p className="text-muted-foreground text-xs">
                成功 {formatNumber(aiUsage?.successCount ?? 0)} 次
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">候选采纳</CardTitle>
              <CheckCircle2 className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatNumber(aiUsage?.appliedCandidateCount ?? 0)}
              </div>
              <p className="text-muted-foreground text-xs">
                采纳率 {aiAdoptionRate}% / 候选 {formatNumber(aiUsage?.candidateCount ?? 0)} 条
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">平均耗时</CardTitle>
              <Timer className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {aiUsage?.averageLatencyMs
                  ? `${(aiUsage.averageLatencyMs / 1000).toFixed(1)}s`
                  : '-'}
              </div>
              <p className="text-muted-foreground text-xs">仅统计成功调用</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">近30天字数</CardTitle>
              <CalendarDays className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(stats.monthWords)}</div>
              <p className="text-muted-foreground text-xs">{stats.activeDays} 天有写作记录</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">活跃日均</CardTitle>
              <TrendingUp className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(stats.averageDailyWords)}</div>
              <p className="text-muted-foreground text-xs">按有写作记录的日期计算</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">最佳写作日</CardTitle>
              <Flame className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(stats.bestWritingDay.words)}</div>
              <p className="text-muted-foreground text-xs">
                {stats.bestWritingDay.date || '暂无记录'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">平均章节字数</CardTitle>
              <BookMarked className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatNumber(
                  stats.totalChapters > 0 ? Math.round(stats.totalWords / stats.totalChapters) : 0
                )}
              </div>
              <p className="text-muted-foreground text-xs">基于全部章节统计</p>
            </CardContent>
          </Card>
        </div>

        {/* 最近7天趋势 */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              <CardTitle>最近7天写作趋势</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {Object.keys(stats.dailyStats).length > 0 ? (
              <div className="space-y-4">
                {Object.entries(stats.dailyStats)
                  .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
                  .map(([date, words]) => {
                    const maxWords = Math.max(...Object.values(stats.dailyStats));
                    const percentage = maxWords > 0 ? (words / maxWords) * 100 : 0;
                    return (
                      <div key={date} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {new Date(date).toLocaleDateString('zh-CN', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                          <span className="font-medium">{formatNumber(words)} 字</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--moge-input-bg)]">
                          <div
                            className="bg-primary h-full transition-all duration-300"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <p className="text-muted-foreground py-8 text-center text-sm">最近7天暂无写作记录</p>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                <CardTitle>近30天写作趋势</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {Object.keys(stats.monthlyStats).length > 0 ? (
                <div className="grid grid-cols-10 gap-2">
                  {Object.entries(stats.monthlyStats)
                    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
                    .map(([date, words]) => {
                      const percentage =
                        monthMaxWords > 0 ? Math.max((words / monthMaxWords) * 100, 8) : 0;
                      return (
                        <div key={date} className="flex flex-col items-center gap-1">
                          <div className="flex h-20 items-end">
                            <div
                              className="bg-primary w-3 rounded-t transition-all duration-300"
                              style={{ height: `${percentage}%` }}
                              title={`${date}: ${formatNumber(words)} 字`}
                            />
                          </div>
                          <span className="text-muted-foreground text-[10px]">
                            {new Date(date).getDate()}
                          </span>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <p className="text-muted-foreground py-8 text-center text-sm">近30天暂无写作记录</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>项目贡献度</CardTitle>
            </CardHeader>
            <CardContent>
              {stats.projectContribution.length > 0 ? (
                <div className="space-y-4">
                  {stats.projectContribution.map((item) => {
                    const percentage =
                      projectMaxWords > 0 ? (item.totalWords / projectMaxWords) * 100 : 0;
                    return (
                      <div key={item.id} className="space-y-2">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="line-clamp-1 font-medium">{item.name}</span>
                          <span className="text-muted-foreground whitespace-nowrap">
                            {formatNumber(item.totalWords)} 字
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--moge-input-bg)]">
                          <div
                            className="bg-primary h-full transition-all duration-300"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <p className="text-muted-foreground text-xs">
                          {item.chapterCount} 章，已发布 {formatNumber(item.publishedWords)} 字
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-muted-foreground py-8 text-center text-sm">暂无项目统计</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 完成情况 */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>文稿状态分布</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {manuscriptStatusItems.map((item) => (
                  <div key={item.label} className="flex items-center justify-between">
                    <span className="text-sm">{item.label}</span>
                    <span className="font-medium">{item.value} 部</span>
                  </div>
                ))}
                <div className="flex items-center justify-between">
                  <span className="text-sm">总计</span>
                  <span className="font-medium">{stats.totalManuscripts} 部</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>发布进度</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span>字数发布率</span>
                    <span className="font-medium">{publishRate}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--moge-input-bg)]">
                    <div
                      className="bg-primary h-full transition-all duration-300"
                      style={{ width: `${publishRate}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span>章节发布率</span>
                    <span className="font-medium">
                      {stats.totalChapters > 0
                        ? Math.round((stats.publishedChapters / stats.totalChapters) * 100)
                        : 0}
                      %
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--moge-input-bg)]">
                    <div
                      className="bg-primary h-full transition-all duration-300"
                      style={{
                        width: `${stats.totalChapters > 0 ? (stats.publishedChapters / stats.totalChapters) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <CardTitle>最近 AI 调用</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {aiUsage?.recentRecords.length ? (
              <div className="space-y-3">
                {aiUsage.recentRecords.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between gap-4 rounded-md border p-3"
                    style={{ borderColor: 'var(--moge-card-border)' }}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--moge-text-main)]">
                        {record.projectName ?? '未关联项目'} · {getAiTaskLabel(record.taskType)}
                      </p>
                      <p className="mt-1 text-xs text-[var(--moge-text-muted)]">
                        {getAiProviderLabel(record.provider)} / {record.model}
                      </p>
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-3 text-right">
                      <span className="text-xs text-[var(--moge-text-muted)]">
                        {record.latencyMs ? `${(record.latencyMs / 1000).toFixed(1)}s` : '-'}
                      </span>
                      <span
                        className={`rounded-md px-2 py-1 text-xs ${
                          getAiJobStatusConfig(record.status).className
                        }`}
                      >
                        {getAiJobStatusConfig(record.status).label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground py-8 text-center text-sm">暂无 AI 调用记录</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
