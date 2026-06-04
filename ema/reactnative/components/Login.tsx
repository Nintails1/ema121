/**
 * Login
 *
 * Simple, developer-focused login screen used by the roster app. Collects a
 * username and calls `onLogin` with the returned user object.
 *
 * Usage:
 * - Call with an `onLogin` callback that accepts the logged-in user.
 *
 * Intent:
 * - Keep the login flow minimal for development/demo purposes. Production
 *   apps should replace this with secure authentication flows.
 *
 * Considerations:
 * - This implementation is intentionally simple (dev-only). Do not reuse for
 *   real authentication without adding secure backends and validation.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text, TextInput } from 'react-native';
import { showAlert } from '../libraries/PlatformAlert';
import TouchableButton from './TouchableButton';
import common from './CommonStyles';
import RosterService from '../libraries/RosterService';

export default function Login({ onLogin }: { onLogin: (user: any) => void }) {
  const [username, setUsername] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const doLogin = async () => {
    if (!username || username.trim() === '') {
      showAlert('Please enter a username');
      return;
    }
    try {
      setLoading(true);
      const user = await RosterService.login(username.trim());
      onLogin(user);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Login failed';
      showAlert('Login error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={common.container}>
      <Text style={common.title}>Isca Augusta — Duty Roster</Text>
      <Text>Enter your username</Text>
      <TextInput
        style={common.input}
        value={username}
        onChangeText={setUsername}
        placeholder="Username"
        testID="login-username"
      />
      <TouchableButton title={loading ? 'Logging in...' : 'Login'} onPress={doLogin} style={common.smallButton} textStyle={common.smallButtonText} />
    </View>
  );
}


