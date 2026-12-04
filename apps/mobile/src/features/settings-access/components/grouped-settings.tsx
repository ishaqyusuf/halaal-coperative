import { avatarClassesFor, initialsFor } from "@/components/ui/list-card"
import { Icon } from "@/components/ui/icon"
import { Pressable } from "@/components/ui/pressable"
import { Text } from "@/components/ui/text"
import { cn } from "@/lib/utils"
import { Children, type ReactNode } from "react"
import { StyleSheet, View } from "react-native"

// Soft tinted tiles (pale tint + coloured glyph), matching SettingsRow and the
// T00 "tinted icon tiles" pattern. Solid fills read too strong on device.
const tileColors = {
  mint: ["bg-accent", "text-accent-foreground"],
  amber: ["bg-tint-warm", "text-tint-warm-foreground"],
  sky: ["bg-tint-sky", "text-tint-sky-foreground"],
  rose: ["bg-tint-vivid", "text-tint-vivid-foreground"],
  lilac: ["bg-tint-lilac", "text-tint-lilac-foreground"],
  neutral: ["bg-surface-raised", "text-foreground-soft"],
  success: ["bg-tint-success", "text-tint-success-foreground"],
  danger: ["bg-tint-danger", "text-tint-danger-foreground"],
} as const

export type SettingsTile = keyof typeof tileColors

export function GroupHeading({ children }: { children: ReactNode }) {
  return (
    <Text
      accessibilityRole="header"
      className="mx-[16px] mb-[7px] tracking-wider text-muted-foreground uppercase"
      variant="caption"
    >
      {children}
    </Text>
  )
}

export function SettingsGroup({
  children,
  flush = false,
  title,
}: {
  children: ReactNode
  flush?: boolean
  title?: string
}) {
  return (
    <View>
      {title ? <GroupHeading>{title}</GroupHeading> : null}
      <View className="overflow-hidden rounded-[14px] bg-card">
        {Children.toArray(children).map((child, index) => (
          <View key={index}>
            {index > 0 ? <SettingsDivider flush={flush} /> : null}
            {child}
          </View>
        ))}
      </View>
    </View>
  )
}

export function SettingsDivider({ flush = false }: { flush?: boolean }) {
  return (
    <View
      className={cn(
        "bg-muted-foreground/30",
        flush ? "ml-[16px]" : "ml-[58px]"
      )}
    >
      <View style={{ height: StyleSheet.hairlineWidth }} />
    </View>
  )
}

export function SettingsAvatar({
  name,
  large = false,
}: {
  name: string
  large?: boolean
}) {
  const tint = avatarClassesFor(name)
  return (
    <View
      className={cn(
        "shrink-0 items-center justify-center rounded-full",
        tint.surface,
        large ? "size-[48px] self-start" : "size-[30px]"
      )}
    >
      <Text
        className={tint.text}
        variant={large ? "section" : "caption"}
      >
        {initialsFor(name)}
      </Text>
    </View>
  )
}

export function SettingsTileIcon({
  icon,
  tone,
}: {
  icon: string
  tone: SettingsTile
}) {
  const [tileClass, iconClass] = tileColors[tone]
  return (
    <View
      className={cn(
        "size-[30px] items-center justify-center rounded-[8px]",
        tileClass
      )}
    >
      <Icon
        className={cn("size-[18px]", iconClass)}
        strokeWidth={2.1}
        name={icon}
      />
    </View>
  )
}

export function GroupedRow({
  accessibilityLabel,
  avatar,
  detail,
  disabled,
  icon,
  onPress,
  primary,
  supporting,
  title,
  tone = "mint",
  trailing,
  value,
  valueTone = "muted",
  large = false,
}: {
  accessibilityLabel?: string
  avatar?: string
  detail?: string
  disabled?: boolean
  icon?: string
  onPress?: () => void
  primary?: boolean
  supporting?: ReactNode
  title: string
  tone?: SettingsTile
  trailing?: ReactNode
  value?: string
  valueTone?: "muted" | "warning" | "success" | "badge"
  large?: boolean
}) {
  const content = (
    <View
      className={cn(
        "min-h-[52px] flex-row items-center gap-[12px] py-[8px] pr-[14px] pl-[16px]",
        large && "min-h-[96px] py-[10px]",
        disabled && "opacity-50"
      )}
    >
      {avatar ? (
        <SettingsAvatar large={large} name={avatar} />
      ) : icon ? (
        <SettingsTileIcon icon={icon} tone={tone} />
      ) : null}
      <View className="min-w-0 flex-1 gap-[2px]">
        <Text
          className={cn(primary && "font-semibold text-primary")}
          variant={large ? "title" : "body"}
        >
          {title}
        </Text>
        {detail ? (
          <Text className="text-muted-foreground" variant="small">
            {detail}
          </Text>
        ) : null}
        {supporting}
      </View>
      {value ? (
        <Text
          className={cn(
            "max-w-[32%] text-right",
            valueTone === "muted" && "text-muted-foreground",
            valueTone === "success" && "text-tint-success-foreground",
            valueTone === "warning" && "text-tint-warm-foreground",
            valueTone === "badge" &&
              "text-hero-foreground rounded-full bg-destructive px-[7px]"
          )}
          variant="label"
        >
          {value}
        </Text>
      ) : null}
      {trailing ??
        (onPress ? (
          <Icon
            className="size-[18px] shrink-0 text-muted-foreground"
            name="ChevronRight"
          />
        ) : null)}
    </View>
  )

  if (!onPress) return content
  return (
    <Pressable
      accessibilityLabel={
        accessibilityLabel ?? [title, detail, value].filter(Boolean).join(", ")
      }
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className="active:bg-muted"
      disabled={disabled}
      haptic
      onPress={onPress}
    >
      {content}
    </Pressable>
  )
}
