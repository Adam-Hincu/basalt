/** How notes are generated. */
export type Preferences = {
  /** BCP 47. Null for the language of the recording. */
  language: string | null;
  customRules: string;
};
