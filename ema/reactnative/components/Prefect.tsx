/**
 * Prefect
 *
 * Administrative UI for managing duty rotation and swapping duties between
 * centuries. Allows moving duties up/down in rotation and swapping assigned
 * centuries for today's duties.
 *
 * Usage:
 * - Mount this component where an admin user needs to manage duty order and
 *   assignments. It relies on `RosterService` for data and actions.
 *
 * Intent:
 * - Provide a straightforward interface for adjusting rotation order and
 *   performing swaps without requiring direct database edits.
 *
 * Considerations:
 * - Operations perform remote calls; display confirmations and handle errors
 *   gracefully. Ensure the user has appropriate permissions before showing
 *   this UI.
 *
 * @packageDocumentation
 */

import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { showAlert } from '../libraries/PlatformAlert';
import common from './CommonStyles';
import TouchableButton from './TouchableButton';
import RosterService from '../libraries/RosterService';
import { formatDateYMD } from '../libraries/DateHelpers';


export default function Prefect() {
  const [duties, setDuties] = React.useState<any[]>([]);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [todayDutyMap, setTodayDutyMap] = React.useState<any[]>([]);

  const fetch = async () => {
    try {
      const d = await RosterService.getDuties();
      // Ensure we always store an array to keep the rendering code simple.
      setDuties(Array.isArray(d) ? d : []);
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : '');
    }
  };

  const fetchTodayAssignments = async () => {
    try {
      const date = formatDateYMD(new Date());
      const rows = await RosterService.getCenturiesDutiesForDate(date);
      // rows is now an array of { dutyId, duty, centuryId, centuryName, date }
      // Store as an array (or empty array on failure) and use `find` later
      // to determine which century is currently assigned to a duty.
      setTodayDutyMap(Array.isArray(rows) ? rows : []);
    } catch (e) {
      showAlert('Error fetching today duties', e instanceof Error ? e.message : '');
    }
  };

  React.useEffect(() => { 
    fetch(); 
    fetchTodayAssignments(); 
  }, []);

  const onSelect = (id: string) => {
    if (selected === id) setSelected(null);
    else setSelected(id);
  };

  const doSwap = async (otherId: string) => {
    if (!selected) { showAlert('Pick one first'); return; }
    try {
      // Perform the swap via the API and refresh local lists afterwards.
      // The server is authoritative for ordering so we re-fetch to keep the
      // UI in sync rather than attempting a local splice.
      await RosterService.swapDuties(selected, otherId);
      showAlert('Swapped');
      setSelected(null);
      fetch();
      fetchTodayAssignments();
    } catch (e) {
      showAlert('Swap failed', e instanceof Error ? e.message : '');
    }
  };

  // Helper to get assigned century for a duty id
  const findAssignedCentury = (dutyId: string) => {
    // Quick lookup in today's duty map. The structure comes from
    // `getCenturiesDutiesForDate` and contains duty/century pairing info.
    return todayDutyMap.find((m:any) => m.dutyId === dutyId);
  };

  const moveUp = async (index: number) => {
    if (index <= 0) return;
    const a = duties[index];
    const b = duties[index-1];
    try {
      // Swap the positions of adjacent duties using the API, then refresh
      // lists to reflect authoritative order returned by the server.
      await RosterService.swapDuties(a.id, b.id);
      fetch();
      fetchTodayAssignments();
    } catch (e) {
      showAlert('Move failed', e instanceof Error ? e.message : '');
    }
  };

  const moveDown = async (index: number) => {
    if (index >= duties.length-1) return;
    const a = duties[index];
    const b = duties[index+1];
    try {
      // Mirror of moveUp for the other direction.
      await RosterService.swapDuties(a.id, b.id);
      fetch();
      fetchTodayAssignments();
    } catch (e) {
      showAlert('Move failed', e instanceof Error ? e.message : '');
    }
  };

  return (
    <View style={common.container}>
      <Text style={common.title}>Duty rotation manager</Text>

      <FlatList
        data={duties}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const assigned = findAssignedCentury(item.id);
          return (
            <View style={[common.item, selected === item.id ? common.selected : {}]}>
                <Text style={common.itemTitle}>{item.name}</Text>
              <Text>Position: {item.position ?? '-'}</Text>
              <Text>Assigned century: {assigned ? (assigned.centuryName || assigned.centuryId) : '—'}</Text>
              <View style={styles.row}>
                <View style={{flexDirection:'row'}}>
                    <TouchableButton title="Up" onPress={() => moveUp(index)} disabled={index===0} style={[common.smallButton, index===0 && common.disabled]} textStyle={common.smallButtonText} />
                    <TouchableButton title="Down" onPress={() => moveDown(index)} disabled={index===duties.length-1} style={[common.smallButton, index===duties.length-1 && common.disabled]} textStyle={common.smallButtonText} />
                </View>
                <View style={{flexDirection:'row'}}>
                    <TouchableButton title={selected === item.id ? 'Unselect' : 'Select'} onPress={() => onSelect(item.id)} style={common.smallButton} textStyle={common.smallButtonText} />
                    <TouchableButton title={'Swap with selected'} onPress={() => doSwap(item.id)} style={[common.smallButton, (!selected || selected === item.id) && common.disabled]} textStyle={common.smallButtonText} />
                  </View>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }
});
