import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Line,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { useTheme, fonts } from '@/theme';
import { AppText } from '@/components/ui/AppText';

function smoothPath(values: number[], width: number, height: number): string {
  if (values.length === 0) return '';
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 0);
  const span = max - min || 1;
  const padding = 6;
  const points = values.map((value, index) => ({
    x: values.length === 1 ? width / 2 : (index / (values.length - 1)) * width,
    y: height - padding - ((value - min) / span) * (height - padding * 2),
  }));

  if (points.length === 1) {
    const point = points[0];
    return point ? `M 0 ${point.y} L ${width} ${point.y}` : '';
  }

  let path = `M ${points[0]?.x ?? 0} ${points[0]?.y ?? height}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    if (!current || !next) continue;
    const midX = (current.x + next.x) / 2;
    path += ` C ${midX} ${current.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  return path;
}

export function Sparkline({
  values,
  color,
  height = 62,
  showDot = true,
  showBaseline = false,
}: {
  values: number[];
  color?: string;
  height?: number;
  showDot?: boolean;
  showBaseline?: boolean;
}) {
  const { colors } = useTheme();
  const stroke = color ?? colors.sage;
  const safeValues = values.length > 1 ? values : [0, ...(values.length ? values : [0])];
  const width = 300;
  const path = smoothPath(safeValues, width, height);
  const gradientId = `spark-${stroke.replace('#', '')}`;
  const min = Math.min(...safeValues, 0);
  const max = Math.max(...safeValues, 0);
  const span = max - min || 1;
  const last = safeValues[safeValues.length - 1] ?? 0;
  const lastX = width;
  const lastY = height - 6 - ((last - min) / span) * (height - 12);

  return (
    <View style={{ width: '100%', height }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={stroke} stopOpacity="0.22" />
            <Stop offset="1" stopColor={stroke} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        {showBaseline ? (
          <Line
            x1="0"
            y1={height - 1}
            x2={width}
            y2={height - 1}
            stroke={colors.border}
            strokeWidth="1"
            strokeDasharray="3 4"
          />
        ) : null}
        <Path
          d={`${path} L ${width} ${height} L 0 ${height} Z`}
          fill={`url(#${gradientId})`}
          stroke="none"
        />
        <Path
          d={path}
          stroke={stroke}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {showDot ? (
          <Circle cx={lastX} cy={lastY} r="3.6" fill={stroke} stroke={colors.surface} strokeWidth="2" />
        ) : null}
      </Svg>
    </View>
  );
}

export interface DonutSegment {
  value: number;
  color: string;
}

export function DonutChart({
  segments,
  size = 190,
  strokeWidth = 18,
  centerLabel,
  centerValue,
  centerSubvalue,
}: {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValue?: string;
  centerSubvalue?: string;
}) {
  const { colors } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, segment) => sum + Math.max(segment.value, 0), 0);
  const gap = total > 0 ? 7 : 0;

  let offset = 0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceMuted}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {total > 0
          ? segments.map((segment, index) => {
              const fraction = Math.max(segment.value, 0) / total;
              const dash = Math.max(fraction * circumference - gap, 0);
              const dashOffset = -offset;
              offset += fraction * circumference;
              return (
                <Circle
                  key={`${segment.color}-${index}`}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={segment.color}
                  strokeWidth={strokeWidth}
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              );
            })
          : null}
      </Svg>
      <View style={{ alignItems: 'center', paddingHorizontal: 18 }}>
        {centerLabel ? (
          <AppText variant="overline" color={colors.muted} style={{ fontSize: 9 }}>
            {centerLabel}
          </AppText>
        ) : null}
        {centerValue ? (
          <AppText
            style={{
              fontFamily: fonts.sansSemiBold,
              fontSize: 22,
              color: colors.ink,
              marginTop: 2,
              letterSpacing: -0.6,
            }}
          >
            {centerValue}
          </AppText>
        ) : null}
        {centerSubvalue ? (
          <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
            {centerSubvalue}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

export function BarChart({
  data,
  height = 150,
}: {
  data: Array<{ label: string; income: number; expense: number }>;
  height?: number;
}) {
  const { colors } = useTheme();
  const width = 320;
  const chartHeight = height - 26;
  const max = Math.max(...data.flatMap((item) => [item.income, item.expense]), 1);
  const groupWidth = width / Math.max(data.length, 1);
  const barWidth = Math.min(13, groupWidth * 0.24);
  const bottom = chartHeight - 6;

  return (
    <View>
      <Svg width="100%" height={chartHeight} viewBox={`0 0 ${width} ${chartHeight}`}>
        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <Line
            key={fraction}
            x1="0"
            x2={width}
            y1={bottom - fraction * (bottom - 14)}
            y2={bottom - fraction * (bottom - 14)}
            stroke={colors.chartGrid}
            strokeWidth="1"
            strokeDasharray={fraction === 1 ? undefined : '3 5'}
          />
        ))}
        {data.map((item, index) => {
          const center = groupWidth * index + groupWidth / 2;
          const incomeHeight = Math.max((item.income / max) * (bottom - 14), item.income > 0 ? 3 : 0);
          const expenseHeight = Math.max(
            (item.expense / max) * (bottom - 14),
            item.expense > 0 ? 3 : 0,
          );
          return (
            <React.Fragment key={item.label}>
              <Rect
                x={center - barWidth - 3}
                y={bottom - incomeHeight}
                width={barWidth}
                height={incomeHeight}
                rx={barWidth / 2}
                fill={colors.chartIncome}
              />
              <Rect
                x={center + 3}
                y={bottom - expenseHeight}
                width={barWidth}
                height={expenseHeight}
                rx={barWidth / 2}
                fill={colors.chartExpense}
              />
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={{ flexDirection: 'row', marginTop: 6 }}>
        {data.map((item) => (
          <View key={item.label} style={{ flex: 1, alignItems: 'center' }}>
            <AppText variant="caption" color={colors.muted} style={{ fontSize: 10.5 }}>
              {item.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}
