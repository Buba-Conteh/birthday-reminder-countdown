import React from "react";
import { StyleSheet, Text, View, ViewStyle, TextStyle } from "react-native";
import Colors from "@/constants/colors";

interface FormFieldProps {
  label: string;
  helperText?: string;
  children: React.ReactNode;
  style?: ViewStyle;
  labelStyle?: TextStyle;
  helperStyle?: TextStyle;
}

export default function FormField({
  label,
  helperText,
  children,
  style,
  labelStyle,
  helperStyle,
}: FormFieldProps) {
  return (
    <View style={[styles.field, style]}>
      <Text style={[styles.label, labelStyle]}>{label}</Text>
      {children}
      {helperText ? <Text style={[styles.helperText, helperStyle]}>{helperText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 12,
  },
  helperText: {
    marginTop: 10,
    fontSize: 14,
    color: Colors.textLight,
  },
});
