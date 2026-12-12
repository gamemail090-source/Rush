import * as Haptics from "expo-haptics";

export type HapticKind = "select" | "light" | "medium" | "heavy" | "success" | "warning" | "error";

export function haptic(kind: HapticKind, enabled: boolean) {
  if (!enabled) return;
  try {
    switch (kind) {
      case "select": // the crisp detent tick when a swipe arms a verdict
        Haptics.selectionAsync();
        break;
      case "light":
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case "medium":
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case "heavy":
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      case "success":
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case "warning":
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case "error":
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
    }
  } catch {
    // haptics unsupported — ignore
  }
}

// A short double-thump, used for rush hour starting.
export function hapticBurst(enabled: boolean) {
  if (!enabled) return;
  haptic("heavy", true);
  setTimeout(() => haptic("heavy", true), 90);
}
