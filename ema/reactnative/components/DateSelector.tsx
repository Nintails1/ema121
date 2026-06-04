/**
 * DateSelector
 *
 * A small control for browsing and choosing dates used by roster views.
 *
 * Usage:
 * - Provide `selectedDate` (YYYY-MM-DD), an `onSetToday` callback and an
 *   `onChangeDate` handler that accepts a delta in days.
 *
 * Intent:
 * - Keep date navigation simple: set today, and move forward/back by one day.
 *
 * Considerations:
 * - Does not provide full calendar navigation — the parent can supply a
 *   calendar view if richer interaction is required.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text } from 'react-native';
import TouchableButton from './TouchableButton';
import common from './CommonStyles';
import { isToday } from '../libraries/DateHelpers';

/**
 * Reusable date selector used in roster views.
 * Props:
 * - selectedDate: YYYY-MM-DD string
 * - onSetToday: set date to today
 * - onChangeDate: change date by delta days (positive/negative)
 */
export default function DateSelector({ selectedDate, onSetToday, onChangeDate }: { selectedDate: string, onSetToday: () => void, onChangeDate: (delta: number) => void }) {
  return (
    <View style={common.buttonRow}>
      <TouchableButton 
        title="Today" 
        testID={'today-button'}
        onPress={onSetToday} 
        style={common.smallButton} 
        textStyle={common.smallButtonText} 
      />
      <Text style={common.dateText} testID={'selected-date'}>{selectedDate}</Text>
      <TouchableButton 
        title="← Prev" 
        testID={'prev-button'}
        onPress={() => onChangeDate(-1)} 
        disabled={isToday(selectedDate)} 
        style={[common.smallButton, isToday(selectedDate) && common.disabled]} 
        textStyle={common.smallButtonText} />
      <TouchableButton 
        title="Next →" 
        testID={'next-button'}
        onPress={() => onChangeDate(1)} 
        style={common.smallButton} 
        textStyle={common.smallButtonText} 
      />
    </View>
  );
}
