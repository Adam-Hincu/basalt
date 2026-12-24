import {
  SignInSheet,
  useSignInGate,
  useSignInText,
} from "@/components/sign-in";
import { WideButton } from "@/components/ui/wide-button";
import { color, messageSheet } from "@/constants/tokens";
import {
  startGeneration,
  stopGeneration,
  useGeneration,
  type GenerationProblem,
} from "@/generation";
import { useTranslation } from "@/i18n";
import type { LibraryItem } from "@/library";
import { ItemPage } from "@/pages/note/components/item-page";
import { Image } from "@expo/ui/swift-ui";
import type { ComponentProps } from "react";
import { Alert } from "react-native";

import { GenerationCard } from "./generation-card";

/** Trying again would end the same way. */
const final: readonly GenerationProblem[] = ["noSpeech", "file"];

function BigButton({
  label,
  systemName,
  onPress,
}: {
  label: string;
  systemName: ComponentProps<typeof Image>["systemName"];
  onPress: () => void;
}) {
  return (
    <WideButton
      label={label}
      icon={
        <Image
          systemName={systemName}
          size={messageSheet.logo}
          color={color.tint}
        />
      }
      fill={color.secondaryGroupedBackground}
      labelColor={color.tint}
      onPress={onPress}
    />
  );
}

/** A recording without notes yet: the player, and a way to generate them. */
export function RecordingPage({ item }: { item: LibraryItem }) {
  const { t } = useTranslation();
  const generation = useGeneration(item.id);
  const gate = useSignInGate();
  const signInText = useSignInText("generate");

  const generate = () => gate.run(() => startGeneration(item.id));

  const confirmStop = () =>
    Alert.alert(
      t("generation.stopConfirm.title"),
      t("generation.stopConfirm.message"),
      [
        { text: t("generation.stopConfirm.continue"), style: "cancel" },
        {
          text: t("generation.stopConfirm.stop"),
          style: "destructive",
          onPress: () => stopGeneration(item.id),
        },
      ],
    );

  return (
    <>
      <ItemPage item={item}>
        {generation ? (
          <GenerationCard generation={generation} onStop={confirmStop} />
        ) : (
          <BigButton
            label={t("note.generateNotes")}
            systemName="brain"
            onPress={generate}
          />
        )}
        {generation?.step === "failed" &&
        !final.includes(generation.problem) ? (
          <BigButton
            label={t("actions.tryAgain")}
            systemName="arrow.clockwise"
            onPress={generate}
          />
        ) : null}
      </ItemPage>
      <SignInSheet {...gate.sheet} {...signInText} />
    </>
  );
}
