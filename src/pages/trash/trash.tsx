import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  NavigationStack,
  useToolbarButton,
} from "@/components/ui/navigation-stack";
import { SheetStatusBar } from "@/components/ui/sheet-status-bar";
import { color, fg } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useItemActions } from "@/library";
import { Button } from "@expo/ui/swift-ui";
import { presentationDetents, tint } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";
import { Alert } from "react-native";

import { TrashList } from "./trash-list";

type TrashSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
  anchor?: ReactNode;
};

/** The trash, in a full-height sheet over its `anchor`. */
export function TrashSheet({
  isPresented,
  onIsPresentedChange,
  anchor,
}: TrashSheetProps) {
  const { t } = useTranslation();
  const toolbarButton = useToolbarButton();
  const actions = useItemActions();

  const confirmDeleteAll = () => {
    Alert.alert(t("trash.deleteAll"), t("trash.deleteAllMessage"), [
      { text: t("actions.cancel"), style: "cancel" },
      {
        text: t("trash.deleteAll"),
        style: "destructive",
        onPress: actions.emptyTrash,
      },
    ]);
  };

  return (
    <>
      {isPresented ? <SheetStatusBar /> : null}
      <BottomSheet
        isPresented={isPresented}
        onIsPresentedChange={onIsPresentedChange}
        anchor={anchor}
      >
        <NavigationStack
          modifiers={[presentationDetents(["large"], { selection: "large" })]}
        >
          <NavigationStack.Header title={t("trash.title")}>
            <NavigationStack.Toolbar placement="topBarLeading">
              <Button
                label={t("trash.deleteAll")}
                systemImage="minus.circle"
                role="destructive"
                onPress={confirmDeleteAll}
                modifiers={[
                  ...toolbarButton,
                  fg.destructive,
                  // What a vertical bar colors its buttons with.
                  tint(color.destructive),
                ]}
              />
            </NavigationStack.Toolbar>
            <NavigationStack.Toolbar placement="topBarTrailing">
              <NavigationStack.CloseButton
                onPress={() => onIsPresentedChange(false)}
              />
            </NavigationStack.Toolbar>
          </NavigationStack.Header>
          <TrashList />
        </NavigationStack>
      </BottomSheet>
    </>
  );
}
