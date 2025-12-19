import React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "@/theme";

type ButtonVariant = "primary" | "secondary" | "ghost" | "outline" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export function AppButton({
  title,
  onPress,
  variant = "primary",
  size = "md",
  style,
  icon,
  loading,
  disabled,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  style?: ViewStyle;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
}) {
  const { theme } = useAppTheme();
  const palette = buildButtonPalette(theme.colors, variant);
  const heights: Record<ButtonSize, number> = { sm: 40, md: 48, lg: 54 };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={disabled || loading ? undefined : onPress}
      style={[
        styles.button,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          height: heights[size],
          opacity: disabled ? 0.6 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <View style={styles.buttonIcon}>{icon}</View> : null}
          <Text style={[styles.buttonText, { color: palette.fg }]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

function buildButtonPalette(colors: any, variant: ButtonVariant) {
  switch (variant) {
    case "secondary":
      return { bg: colors.surface, fg: colors.text, border: colors.border };
    case "outline":
      return { bg: "transparent", fg: colors.text, border: colors.border };
    case "ghost":
      return { bg: "transparent", fg: colors.textMuted, border: "transparent" };
    case "danger":
      return { bg: colors.danger, fg: "#FFFFFF", border: colors.danger };
    default:
      return { bg: colors.primary, fg: "#FFFFFF", border: colors.primary };
  }
}

export function Screen({
  title,
  subtitle,
  actions,
  children,
  scroll = true,
  inset = true,
  footer,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  inset?: boolean;
  footer?: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  const Content = scroll ? ScrollView : View;
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView
      style={[
        styles.safe,
        {
          backgroundColor: theme.colors.background,
          // không set paddingTop ở đây nữa
        },
      ]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={12}
      >
        {title ? (
          <View
            style={[
              styles.header,
              inset && styles.inset,
              {
                borderBottomColor: theme.colors.border,
                // đẩy header xuống khỏi thanh trên của máy + thêm 1 chút
                paddingTop: insets.top + 12,
              },
            ]}
          >
            <View style={styles.headerTextWrap}>
              <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {actions ? <View style={styles.headerActions}>{actions}</View> : null}
          </View>
        ) : null}

        <Content
          style={styles.flex}
          contentContainerStyle={
            scroll ? [styles.content, inset && styles.inset] : undefined
          }
          showsVerticalScrollIndicator={false}
        >
          {children}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Content>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  style,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  style?: ViewStyle;
}) {
  const { theme } = useAppTheme();
  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={styles.sectionTextWrap}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[
              styles.sectionSubtitle,
              { color: theme.colors.textMuted },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function Card({
  title,
  subtitle,
  right,
  children,
  style,
  spacing = "md",
  footer,
}: {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  style?: ViewStyle;
  spacing?: "sm" | "md" | "lg";
  footer?: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  const paddingMap = { sm: 12, md: 16, lg: 22 };
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          padding: paddingMap[spacing],
        },
        style,
      ]}
    >
      {(title || subtitle || right) && (
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderText}>
            {title ? (
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text
                style={[
                  styles.cardSubtitle,
                  { color: theme.colors.textMuted },
                ]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          {right}
        </View>
      )}
      {children}
      {footer ? <View style={styles.cardFooter}>{footer}</View> : null}
    </View>
  );
}

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  helperText,
  error,
  secureTextEntry,
  keyboardType,
  rows = 1,
}: {
  label?: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  helperText?: string;
  error?: string | null;
  secureTextEntry?: boolean;
  keyboardType?: any;
  rows?: number;
}) {
  const { theme } = useAppTheme();
  const borderColor = error ? theme.colors.danger : theme.colors.border;
  return (
    <View style={styles.field}>
      {label ? (
        <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>
          {label}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        multiline={multiline}
        numberOfLines={rows}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        style={[
          styles.input,
          {
            color: theme.colors.text,
            borderColor,
            backgroundColor: theme.colors.surface,
            minHeight: multiline ? Math.max(rows * 20 + 24, 64) : 48,
          },
        ]}
      />
      {helperText ? (
        <Text style={[styles.helperText, { color: theme.colors.textMuted }]}>
          {helperText}
        </Text>
      ) : null}
      {error ? (
        <Text style={[styles.errorText, { color: theme.colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Pill({
  label,
  tone = "neutral",
  icon,
}: {
  label: string;
  tone?: "neutral" | "primary" | "success" | "warning" | "danger" | "info";
  icon?: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  const palette = pillPalette(theme.colors, tone);
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      {icon ? <View style={styles.pillIcon}>{icon}</View> : null}
      <Text style={[styles.pillText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

function pillPalette(colors: any, tone: string) {
  const map: Record<string, { bg: string; fg: string; border: string }> = {
    primary: { bg: `${colors.primary}15`, fg: colors.primary, border: `${colors.primary}40` },
    success: { bg: "#ECFDF3", fg: colors.success, border: "#DCFCE7" },
    warning: { bg: "#FFFBEB", fg: colors.warning, border: "#FEF3C7" },
    danger: { bg: "#FEF2F2", fg: colors.danger, border: "#FEE2E2" },
    info: { bg: "#F0F9FF", fg: colors.info, border: "#E0F2FE" },
    neutral: { bg: colors.surface, fg: colors.textMuted, border: colors.border },
  };
  return map[tone] || map.neutral;
}

export function EmptyState({
  title,
  message,
  action,
  icon,
}: {
  title: string;
  message?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.emptyState}>
      {icon}
      <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
        {title}
      </Text>
      {message ? (
        <Text
          style={[
            styles.emptyMessage,
            { color: theme.colors.textMuted },
          ]}
        >
          {message}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: 12 }}>{action}</View> : null}
    </View>
  );
}

export function ListRow({
  label,
  value,
  helper,
  right,
  onPress,
}: {
  label: string;
  value?: string | React.ReactNode;
  helper?: string;
  right?: React.ReactNode;
  onPress?: () => void;
}) {
  const { theme } = useAppTheme();
  const Content = (
    <View style={[styles.row, { borderColor: theme.colors.border }]}>
      <View style={styles.rowTextWrap}>
        <Text style={[styles.rowLabel, { color: theme.colors.text }]}>
          {label}
        </Text>
        {typeof value === "string" ? (
          <Text
            style={[
              styles.rowValue,
              { color: theme.colors.textMuted },
            ]}
          >
            {value}
          </Text>
        ) : (
          value
        )}
        {helper ? (
          <Text
            style={[
              styles.rowHelper,
              { color: theme.colors.textMuted },
            ]}
          >
            {helper}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
        {Content}
      </TouchableOpacity>
    );
  }
  return Content;
}

export function Divider() {
  const { theme } = useAppTheme();
  return (
    <View
      style={[styles.divider, { backgroundColor: theme.colors.border }]}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // base safe area; paddingTop set động nếu cần
  safe: { flex: 1, paddingTop: 0 },
  inset: { paddingHorizontal: 16 },
  content: { paddingVertical: 16, gap: 12 },
  footer: { marginTop: 12 },
  header: {
    paddingBottom: 8,
    marginBottom: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTextWrap: { flex: 1 },
  headerActions: { marginLeft: 12, flexDirection: "row", gap: 8 },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  headerSubtitle: { fontSize: 14, marginTop: 4 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTextWrap: { flex: 1 },
  sectionTitle: { fontSize: 18, fontWeight: "700" },
  sectionSubtitle: { fontSize: 13, marginTop: 4 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  cardHeaderText: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardSubtitle: { fontSize: 13, marginTop: 2 },
  cardFooter: { marginTop: 12 },
  button: {
    borderRadius: 14,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    borderWidth: 1,
  },
  buttonText: { fontSize: 15, fontWeight: "700" },
  buttonIcon: { marginRight: 6 },
  field: { marginBottom: 12 },
  fieldLabel: { fontSize: 14, fontWeight: "600", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
  },
  helperText: { fontSize: 12, marginTop: 6 },
  errorText: { fontSize: 12, marginTop: 6, fontWeight: "600" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillText: { fontSize: 12, fontWeight: "700" },
  pillIcon: { marginRight: 6 },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginTop: 12 },
  emptyMessage: { fontSize: 14, marginTop: 6, textAlign: "center" },
  row: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowTextWrap: { flex: 1, paddingRight: 12 },
  rowLabel: { fontSize: 14, fontWeight: "600" },
  rowValue: { fontSize: 14, marginTop: 4 },
  rowHelper: { fontSize: 12, marginTop: 4 },
  divider: { height: 1, width: "100%", marginVertical: 12 },
});
