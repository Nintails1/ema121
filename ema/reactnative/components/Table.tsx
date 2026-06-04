/**
 * Table
 *
 * A minimal column-based table renderer for small datasets. Accepts column
 * definitions with optional `render` functions and a list of `rows`.
 *
 * Usage:
 * - Supply `columns` describing the table and `rows` containing data objects.
 *
 * Intent:
 * - Keep rendering logic simple for readability-focused admin lists and small
 *   report screens.
 *
 * Considerations:
 * - Not intended for very large datasets; use FlatList-based approaches for
 *   virtualization if required.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import common from './CommonStyles';

type Column = {
  key: string;
  title: string;
  flex?: number;
  // optional name of a style in commonStyles to apply to cell text
  style?: StyleProp<TextStyle>;
  render?: (row: any) => React.ReactNode;
};

export default function Table({ columns, rows = [], headerStyle }: { columns: Column[]; rows?: any[]; headerStyle?: StyleProp<TextStyle> }) {
  return (
    <View style={common.itemList}>
      <View style={[common.itemRow, { paddingVertical: 6 }]}> 
        {columns.map(column => (
          <Text key={column.key} style={[{ flex: column.flex ?? 1 }, headerStyle]}>{column.title}</Text>
        ))}
      </View>

      {rows.map((row: any) => (
        <View style={common.itemRow} key={row.id}>
          {columns.map(column => (
            <View key={column.key} style={{ flex: column.flex ?? 1 }}>
              {/* If a column provides a `render` function use it so callers can
                  render complex cell content; otherwise just show the raw
                  property converted to string. This keeps the table flexible
                  for simple and custom cell rendering. */}
              {column.render ? column.render(row) : <Text style={column.style as any}>{String(row[column.key] ?? '')}</Text>}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
