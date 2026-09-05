import { cacheMarkdownImage, isHttpUrl, type ImageNode } from "@/api/markdown";
import {
  clipSquircle,
  color,
  fg,
  fill,
  flexLeading,
  fontStyle,
  markdownImageMax,
  pad,
  space,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Image, Text, VStack } from "@expo/ui/swift-ui";
import { frame, onTapGesture } from "@expo/ui/swift-ui/modifiers";
import * as Linking from "expo-linking";
import { useEffect, useState } from "react";
import { useMarkdownRender } from "../context";

type MarkdownImageProps = {
  node: ImageNode;
  inline?: boolean;
};

export function MarkdownImage({ node, inline = false }: MarkdownImageProps) {
  const { t } = useTranslation();
  const { onImagePress } = useMarkdownRender();
  const [uri, setUri] = useState<string | null>(
    node.url.startsWith("file:") ? node.url : null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (node.url.startsWith("file:")) {
      setUri(node.url);
      setFailed(false);
      return;
    }
    let cancelled = false;
    void cacheMarkdownImage(node.url).then((local) => {
      if (cancelled) return;
      if (local) {
        setUri(local);
        setFailed(false);
      } else {
        setUri(null);
        setFailed(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [node.url]);

  const open = () => {
    if (onImagePress) onImagePress(node.url);
    else if (isHttpUrl(node.url) || node.url.startsWith("file:")) {
      void Linking.openURL(node.url);
    }
  };

  const alt = node.alt.trim();

  if (inline) {
    return (
      <Text
        modifiers={[
          fontStyle("body"),
          fg.tint,
          onTapGesture(open),
        ]}
      >
        {alt || t("markdown.imageOpen")}
      </Text>
    );
  }

  if (uri) {
    return (
      <VStack
        alignment="center"
        spacing={space.xs}
        modifiers={[flexLeading]}
      >
        <Image
          uiImage={uri}
          onPress={open}
          modifiers={[
            flexLeading,
            frame({
              maxWidth: Infinity,
              maxHeight: markdownImageMax,
              alignment: "center",
            }),
            clipSquircle("control"),
          ]}
        />
        {alt ? (
          <Text modifiers={[fontStyle("caption"), fg.secondary, ...wrapText]}>
            {alt}
          </Text>
        ) : null}
      </VStack>
    );
  }

  return (
    <VStack
      alignment="center"
      spacing={space.xs}
      modifiers={[
        flexLeading,
        fill(color.secondaryGroupedBackground, "control"),
        pad.all("sm"),
        onTapGesture(open),
      ]}
    >
      <Image systemName="photo" color={color.secondaryLabel} />
      <Text modifiers={[fontStyle("subheadline"), fg.secondary, ...wrapText]}>
        {failed || !isHttpUrl(node.url)
          ? alt || t("markdown.imageUnavailable")
          : alt || t("markdown.imageOpen")}
      </Text>
    </VStack>
  );
}
