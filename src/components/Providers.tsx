import { App, ConfigProvider, theme } from "antd";
import { IntlProvider } from "use-intl";
import { ANTD_LOCALES } from "@/i18n";
import { MESSAGES } from "@/i18n/messages";
import { LANGUAGES, type Language } from "@/lib/languages";

/** Language and theme for everything inside. The app and Storybook share it. */
export default function Providers({
  language,
  isDark,
  children,
}: {
  language: Language;
  isDark: boolean;
  children: React.ReactNode;
}) {
  const { locale, dir } = LANGUAGES[language];

  return (
    <IntlProvider locale={locale} messages={MESSAGES[language]} timeZone="UTC">
      <ConfigProvider
        locale={ANTD_LOCALES[language]}
        direction={dir}
        theme={{
          algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
          // The default blue is too light for white button text (4.1:1)
          // Likewise for the red text on the Remove buttons
          token: {
            colorPrimary: "#0958d9",
            colorLink: isDark ? "#69b1ff" : "#0958d9",
            colorError: isDark ? "#ff7875" : "#cf1322",
          },
          // The dark algorithm leaves the slider barely visible
          components: isDark
            ? {
                Slider: {
                  trackBg: "#4096ff",
                  trackHoverBg: "#69b1ff",
                  handleColor: "#4096ff",
                },
              }
            : undefined,
        }}
      >
        <App>{children}</App>
      </ConfigProvider>
    </IntlProvider>
  );
}
