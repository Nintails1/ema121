/**
 * Panel
 *
 * Small container with an optional header and expandable content. Useful for
 * grouping related UI pieces with a consistent panel style.
 *
 * Usage:
 * - Provide `title`, `headerRight`, and children. Use `expandable` to enable
 *   collapse/expand behaviour; supports both controlled (`expanded`) and
 *   uncontrolled (`defaultExpanded`) modes.
 *
 * Intent:
 * - Encapsulate a reusable panel pattern so callers can focus on content.
 *
 * Considerations:
 * - When `expandable` is used in controlled mode, parent must manage `expanded`.
 * - Keep headerRight small to avoid layout overflow on narrow screens.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text } from 'react-native';
import common from './CommonStyles';
import TouchableButton from './TouchableButton';

type PanelProps = {
  title?: string;
  headerRight?: React.ReactNode;
  children?: React.ReactNode;
  expandable?: boolean;
  expanded?: boolean; // controlled
  defaultExpanded?: boolean; // uncontrolled
  onToggle?: (expanded: boolean) => void;
  key?: string;
  testID?: string;
};

export default function Panel({ title, headerRight, children, expandable, expanded, defaultExpanded, onToggle, testID }: PanelProps) {
  const [internal, setInternal] = React.useState<boolean>(!!defaultExpanded);
  const isControlled = typeof expanded === 'boolean';
  // Support both controlled and uncontrolled expansion modes:
  // - Controlled: parent passes `expanded` and owns the state
  // - Uncontrolled: component manages internal open/closed state
  const isOpen = isControlled ? expanded! : internal;

  const handleToggle = () => {
    const next = !isOpen;
    if (!isControlled) setInternal(next);
    onToggle && onToggle(next);
  };

  return (
    <View style={common.panel} testID={testID}>
      {(title || headerRight || expandable) ? (
        <View style={common.panelHeader}>
          {title ? <Text style={common.panelHeaderText}>{title}</Text> : null}
          {headerRight ? headerRight : null}
          {expandable ? (
            <TouchableButton title={isOpen ? 'Hide' : 'Show details'} onPress={handleToggle} style={common.headerButton} textStyle={common.headerButtonText} testID="show-details"/>
          ) : null}
        </View>
      ) : null}
      {(!expandable || isOpen) ? children : null}
    </View>
  );
}
