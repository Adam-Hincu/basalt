import {
  SignInSheet,
  useSignInGate,
  useSignInText,
} from "@/components/sign-in";
import { ProminentButton } from "@/components/ui/prominent-button";
import {
  startGeneration,
  stopGeneration,
  useGeneration,
  type GenerationProblem,
} from "@/generation";
import { useTranslation } from "@/i18n";
import type { LibraryItem } from "@/library";
import { ItemPage } from "@/pages/note/components/item-page";
import { Alert } from "react-native";

import { GenerationCard } from "./generation-card";

/** Trying again would end the same way. */
const final: readonly GenerationProblem[] = ["noSpeech", "file"];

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
          <ProminentButton
            label={t("note.generateNotes")}
            systemImage="brain"
            onPress={generate}
          />
        )}
        {generation?.step === "failed" &&
        !final.includes(generation.problem) ? (
          <ProminentButton
            label={t("actions.tryAgain")}
            systemImage="arrow.clockwise"
            onPress={generate}
          />
        ) : null}
      </ItemPage>
      <SignInSheet {...gate.sheet} {...signInText} />
    </>
  );
}
