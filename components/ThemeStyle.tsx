import { themeCss, type Appearance } from "@/data/theme";

/** Applies the theme colours saved in Admin → Appearance. */
export default function ThemeStyle({ appearance }: { appearance: Appearance }) {
  return <style id="aura-theme" dangerouslySetInnerHTML={{ __html: themeCss(appearance) }} />;
}
