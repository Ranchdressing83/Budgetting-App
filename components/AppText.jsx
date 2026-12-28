import { COLORS } from '@/constants/colors';
import { FONTS } from '@/constants/fonts';
import React from 'react';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput } from 'react-native';

const FAMILY_BY_WEIGHT = {
  500: FONTS.medium,
  600: FONTS.bold,
  700: FONTS.bold,
  800: FONTS.bold,
  bold: FONTS.bold,
};

// Each weight is a separate font file, so translate fontWeight into a family.
function resolveFont(style) {
  const flat = StyleSheet.flatten(style) || {};
  return {
    fontFamily: flat.fontFamily || FAMILY_BY_WEIGHT[flat.fontWeight] || FONTS.regular,
    fontWeight: 'normal',
  };
}

export function Text({ style, ...props }) {
  return <NativeText {...props} style={[style, resolveFont(style)]} />;
}

export function TextInput({ style, ...props }) {
  return (
    <NativeTextInput
      placeholderTextColor={COLORS.gray}
      {...props}
      style={[{ color: COLORS.black }, style, resolveFont(style)]}
    />
  );
}
