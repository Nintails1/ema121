/**
 * App
 *
 * Root entry component for the React Native roster app. Responsible for:
 * - Holding simple authentication state (`user`) for the demo app
 * - Showing the `Login` screen when not signed in
 * - Rendering the appropriate role-specific screen after login
 * - Providing a single sign-out action used by the UI
 *
 * Notes:
 * - This file is intentionally minimal — it delegates loading and business
 *   logic to hooks/services used by child components (e.g. `useRoster`).
 * - The app uses developer-focused, in-memory auth for demos; replace with
 *   a production auth flow for real deployments.
 */
import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { showAlert } from './libraries/PlatformAlert';
import common from './components/CommonStyles';
import Login from './components/Login';
import Centurion from './components/Centurion';
import Legionary from './components/Legionary';
import Prefect from './components/Prefect';
import ErrorBoundary from './components/ErrorBoundary';
import TouchableButton from './components/TouchableButton';
import { User } from 'libraries/Types';

export default function App() {
  const [user, setUser] = React.useState<User | null>(null);

  const onLogin = (u: User) => {
    setUser(u);
  };

  const signOut = () => {
    showAlert('Signing out');
    setUser(null);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={common.container}>
        <Text style={common.header}>Isca Augusta — Duty Roster Manager</Text>

        { !user && <Login onLogin={onLogin} /> }

        { user && (
          <View style={{ width: '100%' }}>
            <View style={common.userRow}>
              <Text>Welcome {user.name} ({user.roleId})</Text>
              <TouchableButton style={common.smallButton} textStyle={common.smallButtonText} title="Sign out" onPress={signOut} />
            </View>

            <ErrorBoundary>
              { user.roleId === 'CENTURION' && <Centurion user={user} /> }
              { user.roleId === 'LEGIONARY' && <Legionary user={user} /> }
              { user.roleId === 'PREFECT' && <Prefect /> }
            </ErrorBoundary>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 }
});