/**
 * PickerBox
 *
 * A lightweight selectable list used to present choices (e.g., contubernia)
 * in a compact vertical list of buttons.
 *
 * Usage:
 * - Provide `items`, optional `getKey`/`getLabel` helpers and `onSelect`.
 * - Optionally render a `Cancel` button via `onCancel`.
 *
 * Intent:
 * - Offer a simple, reusable selection UI that works well on mobile.
 *
 * Considerations:
 * - Selection state is managed internally but also reported to `onSelect`.
 * - Keep item rendering light; avoid embedding heavy subcomponents.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text } from 'react-native';
import TouchableButton from './TouchableButton';
import common from './CommonStyles';

export type PickerBoxItem = {
  id: string;
  name: string;
}

type PickerBoxProps<T extends PickerBoxItem> = {
  items: T[];
  getKey?: (item: T) => string;
  getLabel?: (item: T) => string;
  onSelect?: (item: T) => void;
  onCancel?: () => void;
  emptyMessage?: string;
  selectedItem?: T | null;
  testID?: string;
  title?: string;
}

export default function PickerBox<T extends PickerBoxItem>({
  items,
  getKey = (i: T) => (i as unknown as PickerBoxItem).id,
  getLabel = (i: T) => ((i as unknown as PickerBoxItem).name || (i as unknown as PickerBoxItem).id),
  onSelect,
  onCancel,
  emptyMessage = 'No items available',
  selectedItem = null,
  testID,
  title
}: PickerBoxProps<T>) {
  const [selected, setSelected] = React.useState<T | null>(selectedItem || null);

  const handleSelect = (item: T) => {
    // Track local selection to provide immediate visual feedback. We also
    // call the optional `onSelect` callback so parents receive the selection
    // event and can update their state or perform side-effects.
    setSelected(item);
    if (onSelect) onSelect(item);
  };

  return (
    <View style={common.pickerBox} testID={testID}>
      {title && <Text style={common.pickerBoxTitle} testID={`${testID}-title`}>{title}</Text>}
      {(!items || items.length === 0) ? (
        <Text>{emptyMessage}</Text>
      ) : (
        items.map(item => (
          <TouchableButton 
            key={getKey(item)} 
            title={getLabel(item)} 
            onPress={() => handleSelect(item)} 
            style={[common.pickerItem, item == selected ? common.pickerItemSelected : undefined]} bare={true} 
            testID={`picker-item-${getKey(item)}`}
          />
        ))
      )}
      { onCancel && 
        <TouchableButton 
          title={'Cancel'} 
          onPress={onCancel} 
          style={common.smallButton} 
          textStyle={common.smallButtonText} 
          testID={`picker-cancel`} 
        />}
    </View>
  );
}
