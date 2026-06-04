/**
 * TouchableButton
 *
 * Small wrapper around `Pressable` that centralizes visual styling and
 * behavior for buttons used throughout the app. Supports a `bare` mode for
 * list-item style buttons.
 *
 * Usage:
 * - Use in place of direct `Pressable`/`TouchableOpacity` to ensure consistent
 *   spacing, disabled handling and text styling.
 *
 * Intent:
 * - Provide a single source of truth for button visuals so changes are
 *   reflected app-wide.
 *
 * Considerations:
 * - Keep button contents light; heavy children may affect touch responsiveness.
 * - `bare` mode disables the base button background so it's suitable for
 *   picker items and inline controls.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Pressable, Text } from 'react-native';
import common from './CommonStyles';

type TouchableButtonProps = {
  title?: string;
  children?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: any;
  textStyle?: any;
  activeOpacity?: number;
  bare?: boolean;
  testID?: string;
};

export default function TouchableButton({ title, children, onPress, disabled = false, style, textStyle, bare = false, testID }: TouchableButtonProps) {
  const baseStyle = bare ? null : common.button;
  const baseDisabled = bare ? null : common.buttonDisabled;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      // Compose styles based on `bare` and `disabled` flags and apply a
      // visual pressed state. The `pressed` callback form is used so the
      // button can adjust appearance while the user touches it.
      style={({pressed}) => [baseStyle, disabled ? baseDisabled : null, style, pressed && (bare ? common.pickerItemActive : { opacity: 0.85 })]}
    >
      {children ? children : <Text style={[bare ? common.pickerItemText : common.buttonText, disabled ? (bare ? common.pickerItemText : common.buttonTextDisabled) : null, textStyle]}>{title}</Text>}
    </Pressable>
  );
}

