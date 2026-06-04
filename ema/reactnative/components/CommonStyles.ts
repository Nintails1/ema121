/**
 * commonStyles
 *
 * Centralized styles used across the small roster app components. Exported as
 * a `StyleSheet` object to encourage consistent visual language.
 *
 * Usage:
 * - Import default `common` and reuse named styles (e.g. `common.container`).
 *
 * Intent:
 * - Reduce duplication and keep a single place for common layout and
 *   typography patterns for easy maintenance.
 *
 * Considerations:
 * - Keep styles generic and unopinionated; component-specific overrides
 *   can be applied by parents where necessary.
 *
 * @packageDocumentation
 */
import { StyleSheet } from 'react-native';

const common = StyleSheet.create({
  button: {
    padding: 10,
    borderRadius: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonDisabled: { backgroundColor: '#f5f5f5', borderColor: '#eee' },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' },
  buttonText: { fontWeight: '600' },
  buttonTextDisabled: { color: '#999' },
  buttonWrapper: { flex: 1, marginHorizontal: 4 },
  colLeft: { flex: 1 },
  colRight: { alignSelf: 'center' },
  container: { padding: 12 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, justifyContent: 'space-between' },
  dateText: { marginHorizontal: 8, fontWeight: '600' },
  disabled: { opacity: 0.5 },
  header: { fontSize: 18, fontWeight: 'bold', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 8, marginVertical: 6 },
  item: { padding: 10, borderWidth: 1, borderColor: '#ddd', marginVertical: 6, borderRadius: 4 },
  itemTitle: { fontWeight: '600' },
  label: { fontWeight: '600', marginTop: 6 },
  panel: { padding: 8, borderWidth: 1, borderColor: '#eee', borderRadius: 4, marginVertical: 6 },
  pickerBox: { paddingTop: 8 },
  panelHeader: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#0077ff', paddingVertical: 8, paddingHorizontal: 10, borderTopLeftRadius: 4, borderTopRightRadius: 4, marginHorizontal: -8, marginTop: -8, borderBottomWidth: 4, borderBottomColor: '#fff', marginBottom: 4 },
  panelHeaderText: { color: '#fff', fontWeight: '700' },
  itemHeader: { marginHorizontal: -10, marginTop: -10, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  itemList: { marginTop: 8 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  pickerContainer: { borderWidth: 1, borderColor: '#ccc', borderRadius: 4, marginVertical: 6 },
  pickerItem: { marginLeft: 4, marginRight: 4, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  pickerItemText: { fontWeight: '400' },
  pickerItemTextSelected: { fontWeight: '700' },
  pickerItemActive: { backgroundColor: '#f0f8ff' },
  pickerItemSelected: { backgroundColor: '#71aeff' },
  pickerBoxTitle: { fontWeight: '600', marginBottom: 4 },
  row: { flexDirection: 'row', marginTop: 6 },
  section: { marginBottom: 12 },
  selected: { borderColor: '#0077ff', backgroundColor: '#eef6ff' },
  smallButton: { backgroundColor: '#0077ff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 4},
  headerButton: { backgroundColor: '#eef6ff', paddingVertical: 0, paddingHorizontal: 10, borderRadius: 4 },
  smallButtonMargin: { marginLeft: 6 },
  smallButtonText: { color: '#fff', fontWeight: '600' },
  headerButtonText: { color: '#0077ff', fontWeight: '600' },
  primaryButton: { backgroundColor: '#ff6b00' },
  primaryButtonText: { color: '#fff', fontWeight: '700' },
  smallSection: { marginVertical: 8 },
  slotRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: 'bold' },
  twoColumn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  userRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }
});

export default common;
