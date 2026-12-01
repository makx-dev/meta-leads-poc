import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, FlatList, SafeAreaView, ActivityIndicator, Platform, AppState, AppStateStatus } from 'react-native';
import { StatusBar } from 'expo-status-bar';

interface Lead {
  leadgen_id: string;
  created_at?: string;
  created_time?: string;
  name: string;
  email: string;
  phone: string;
}

const API_BASE_URL = 'https://awhile-riveting-overstock.ngrok-free.dev';

export default function App() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // State for Live/Offline status
  const [isLive, setIsLive] = useState(false);

  const latestLeadIdRef = useRef<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchLeads = async () => {
    try {
      const sinceParam = latestLeadIdRef.current ? `?since=${latestLeadIdRef.current}` : '';
      const url = `${API_BASE_URL}/leads${sinceParam}`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');

      const newLeads: Lead[] = await response.json();

      setIsLive(true);

      if (newLeads.length > 0) {
        latestLeadIdRef.current = newLeads[0].leadgen_id;
        setLeads((prevLeads) => {
          const combined = [...newLeads, ...prevLeads];
          const uniqueLeadsMap = new Map();
          combined.forEach(lead => uniqueLeadsMap.set(lead.leadgen_id, lead));
          return Array.from(uniqueLeadsMap.values());
        });
      }
    } catch (err: any) {
      console.error(err);
      setIsLive(false);
    } finally {
      setIsLoading(false);
    }
  };

  const startPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    fetchLeads();
    intervalRef.current = setInterval(fetchLeads, 3000);
  };

  const stopPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    // Start polling when app loads
    startPolling();

    // Define what happens when the AppState changes
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        console.log('App came to foreground. Resuming polling.');
        startPolling();
      } else if (nextAppState === 'background' || nextAppState === 'inactive') {
        console.log('App went to background. Pausing polling.');
        stopPolling();
      }
    };

    // Subscribe to AppState changes
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    // Cleanup on unmount
    return () => {
      stopPolling();
      subscription.remove();
    };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Recent Leads</Text>
          <Text style={styles.subtitle}>Polling every 3s</Text>
        </View>

        {/* 4. ADD THIS: The Badge UI */}
        <View style={[styles.badge, isLive ? styles.badgeLive : styles.badgeOffline]}>
          <View style={[styles.dot, isLive ? styles.dotLive : styles.dotOffline]} />
          <Text style={styles.badgeText}>{isLive ? 'Live' : 'Offline'}</Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0066ff" />
          <Text style={styles.loadingText}>Connecting to server...</Text>
        </View>
      ) : leads.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>No leads yet.</Text>
          <Text style={styles.emptySubtext}>Submit a test lead in Meta to see it here!</Text>
        </View>
      ) : (
        <FlatList
          data={leads}
          keyExtractor={(item) => item.leadgen_id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.nameText}>{item.name}</Text>
              <Text style={styles.detailText}>{item.email}</Text>
              <Text style={styles.detailText}>{item.phone}</Text>
              <Text style={styles.dateText}>
                {new Date(item.created_at || item.created_time || Date.now()).toLocaleTimeString()}
              </Text>
            </View>
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5' },
  header: {
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    marginBottom: 10,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    // 5. ADD THESE to layout the badge next to the title
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#1a1a1a' },
  subtitle: { fontSize: 16, color: '#65676b', marginTop: 4 },

  // 6. ADD THESE for the Badge styling
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f0f2f5',
  },
  badgeLive: { backgroundColor: '#e7f5ea' }, // Light green
  badgeOffline: { backgroundColor: '#ffebe9' }, // Light red
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  dotLive: { backgroundColor: '#1a7f37' }, // Solid green
  dotOffline: { backgroundColor: '#cf222e' }, // Solid red
  badgeText: { fontSize: 14, fontWeight: '600', color: '#333' },

  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { marginTop: 10, color: '#65676b' },
  emptyText: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  emptySubtext: { fontSize: 14, color: '#65676b', marginTop: 5, textAlign: 'center' },
  listContainer: { paddingHorizontal: 16, paddingBottom: 20 },
  card: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e4e6eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  nameText: { fontSize: 18, fontWeight: '600', color: '#1a1a1a', marginBottom: 4 },
  detailText: { fontSize: 14, color: '#65676b', marginTop: 2 },
  dateText: { fontSize: 12, color: '#8a8d91', marginTop: 8, fontStyle: 'italic' }
});