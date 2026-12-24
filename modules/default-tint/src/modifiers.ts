import { createModifier } from "@expo/ui/swift-ui/modifiers";
import { requireOptionalNativeModule } from "expo";

// Registers the modifier: a native module may only be created once it is asked for.
requireOptionalNativeModule("DefaultTint");

/** Gives a view the system's own tint again, inside a `Host` that sets one. */
export const defaultTint = () => createModifier("defaultTint", {});
