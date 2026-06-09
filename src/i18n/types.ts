import type { ja } from "./messages/ja";

export type Locale = "ja" | "en";

export type LocalePreference = "auto" | Locale;

export type Messages = typeof ja;

type Join<K extends string, P extends string> = `${K}.${P}`;

type NestedKeyOf<T, Prefix extends string = ""> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends object
        ? NestedKeyOf<T[K], Prefix extends "" ? K : Join<Prefix, K>>
        : Prefix extends ""
          ? K
          : Join<Prefix, K>;
    }[keyof T & string]
  : never;

export type TranslationKey = NestedKeyOf<Messages>;
