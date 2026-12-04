import { Icon } from "@/components/ui/icon"
import { Pressable } from "@/components/ui/pressable"
import { useAuthContext } from "@/hooks/use-auth"
import { useColors } from "@/hooks/use-color"
import { useMobileRuntime } from "@/runtime/mobile-runtime-provider"
import { useRef, useState } from "react"
import { ActivityIndicator, Alert } from "react-native"
import {
  formatWorkspaceRoleLabel,
  type WorkspaceRole,
} from "../presentation/workspace-role-presentation"

/**
 * 44pt round hero button that switches workspace (member ⇄ admin) without a
 * trip to More. Two workspaces switch on one tap; more open a picker. It
 * renders nothing for an account with a single workspace.
 */
export function WorkspaceSwitchButton({ testID }: { testID?: string }) {
  const { profile, switchRole } = useAuthContext()
  const runtime = useMobileRuntime()
  const colors = useColors()
  const [switching, setSwitching] = useState(false)
  const busy = useRef(false)

  const others =
    profile?.availableRoles?.filter(
      (role) => role.id !== profile.activeMembershipId
    ) ?? []
  if (!profile || others.length === 0) return null

  async function switchTo(role: WorkspaceRole) {
    if (busy.current) return
    busy.current = true
    setSwitching(true)
    try {
      await runtime.runOnlineOperation("command", () => switchRole(role.id))
    } catch {
      Alert.alert("Workspace switch failed.", "Check your connection and try again.")
    } finally {
      busy.current = false
      setSwitching(false)
    }
  }

  const single = others.length === 1 ? others[0] : null
  const label = single
    ? `Switch to ${formatWorkspaceRoleLabel(single.role)} workspace`
    : "Switch workspace"

  function onPress() {
    if (single) {
      void switchTo(single)
      return
    }
    Alert.alert("Switch workspace", undefined, [
      ...others.map((role) => ({
        onPress: () => void switchTo(role),
        text: formatWorkspaceRoleLabel(role.role),
      })),
      { style: "cancel" as const, text: "Cancel" },
    ])
  }

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ busy: switching, disabled: switching }}
      className="size-[44px] items-center justify-center rounded-full bg-hero-foreground/15"
      disabled={switching}
      haptic
      hitSlop={4}
      onPress={onPress}
      testID={testID}
    >
      {switching ? (
        <ActivityIndicator color={colors.heroForeground} />
      ) : (
        <Icon className="size-md text-hero-foreground" name="ArrowLeftRight" />
      )}
    </Pressable>
  )
}
