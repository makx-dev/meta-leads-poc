import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, FlatList, SafeAreaView, ActivityIndicator, Platform } from 'react-native';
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
  const [error, setError] = useState<string | null>(null);

  const latestLeadIdRef = useRef<string | null>(null);

  const fetchLeads = async () => {
    try {
      const sinceParam = latestLeadIdRef.current ? `?since=${latestLeadIdRef.current}` : '';
      const url = `${API_BASE_URL}/leads${sinceParam}`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');

      const newLeads: Lead[] = await response.json();


      if (newLeads.length > 0) {

        latestLeadIdRef.current = newLeads[0].leadgen_id;

        setLeads((prevLeads) => {

          const combined = [...newLeads, ...prevLeads];


          const uniqueLeadsMap = new Map();
          combined.forEach(lead => uniqueLeadsMap.set(lead.leadgen_id, lead));

          return Array.from(uniqueLeadsMap.values());
        });
      }

      setError(null);
    } catch (err: any) {
      console.error(err);
      setError('Failed to connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    fetchLeads();
    const intervalId = setInterval(() => {
      fetchLeads();
    }, 3000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Recent Leads</Text>
        <Text style={styles.subtitle}>Live Polling (3s)</Text>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0066ff" />
          <Text style={styles.loadingText}>Connecting to server...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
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
  container: {
    flex: 1,
    backgroundColor: '#f0f2f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#65676b',
  },
  errorText: {
    fontSize: 16,
    color: '#e41e3f',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 15,
    color: '#65676b',
    textAlign: 'center',
  },
  header: {
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  subtitle: {
    fontSize: 16,
    color: '#65676b',
    marginTop: 4,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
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
  nameText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  detailText: {
    fontSize: 14,
    color: '#65676b',
    marginTop: 2,
  },
  dateText: {
    fontSize: 12,
    color: '#8a8d91',
    marginTop: 6,
  },
});