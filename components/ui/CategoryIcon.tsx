import {
  Briefcase,
  Car,
  CircleEllipsis,
  Coffee,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Plane,
  PlusCircle,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';

const ICONS: Record<string, LucideIcon> = {
  wallet: Wallet,
  briefcase: Briefcase,
  'trending-up': TrendingUp,
  gift: Gift,
  'plus-circle': PlusCircle,
  utensils: Utensils,
  'shopping-bag': ShoppingBag,
  car: Car,
  film: Film,
  receipt: Receipt,
  'heart-pulse': HeartPulse,
  'graduation-cap': GraduationCap,
  'shopping-cart': ShoppingCart,
  home: Home,
  plane: Plane,
  coffee: Coffee,
  'circle-ellipsis': CircleEllipsis,
};

export function CategoryIcon({
  name,
  color = '#2C4A3A',
  size = 18,
  backgroundColor,
  containerSize = 40,
}: {
  name: string;
  color?: string;
  size?: number;
  backgroundColor?: string;
  containerSize?: number;
}) {
  const Icon = ICONS[name] ?? CircleEllipsis;
  return (
    <View
      style={{
        width: containerSize,
        height: containerSize,
        borderRadius: containerSize / 2.6,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: backgroundColor ?? `${color}18`,
      }}
    >
      <Icon size={size} color={color} strokeWidth={1.6} />
    </View>
  );
}

export function categoryIconNames(): string[] {
  return Object.keys(ICONS);
}
