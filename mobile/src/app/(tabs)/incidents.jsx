import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, Plus, Calendar, Filter, Eye } from 'lucide-react-native';

export default function IncidentsScreen() {
  const insets = useSafeAreaInsets();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchIncidents();
  }, [filter]);

  const fetchIncidents = async () => {
    try {
      let url = '/api/incidents?limit=50';
      if (filter !== 'all') {
        url += `&severity=${filter}`;
      }

      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setIncidents(data.incidents || []);
      }
    } catch (error) {
      console.error('Error fetching incidents:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchIncidents();
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#DC2626';
      case 'high': return '#D97706';
      case 'medium': return '#CA8A04';
      case 'low': return '#059669';
      default: return '#6B7280';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'resolved': return '#059669';
      case 'investigating': return '#D97706';
      case 'reported': return '#DC2626';
      case 'false_alarm': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const handleReportIncident = () => {
    Alert.alert(
      'Report New Incident',
      'What type of incident would you like to report?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Harassment', onPress: () => reportIncident('harassment') },
        { text: 'Suspicious Activity', onPress: () => reportIncident('suspicious_activity') },
        { text: 'Other', onPress: () => reportIncident('other') }
      ]
    );
  };

  const reportIncident = async (type) => {
    try {
      const incidentData = {
        incident_type: type,
        severity: 'medium',
        detection_method: 'manual_report',
        description: 'User reported incident from mobile app'
      };

      const response = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(incidentData)
      });

      if (response.ok) {
        Alert.alert('Success', 'Incident reported successfully');
        fetchIncidents();
      } else {
        throw new Error('Failed to report incident');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to report incident. Please try again.');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading incidents...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <AlertTriangle size={24} color="#FF5224" />
          <Text style={styles.headerTitle}>Incidents</Text>
        </View>
        <TouchableOpacity style={styles.reportButton} onPress={handleReportIncident}>
          <Plus size={16} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {['all', 'critical', 'high', 'medium', 'low'].map((filterOption) => (
            <TouchableOpacity
              key={filterOption}
              style={[
                styles.filterTab,
                filter === filterOption && styles.filterTabActive
              ]}
              onPress={() => setFilter(filterOption)}
            >
              <Text style={[
                styles.filterTabText,
                filter === filterOption && styles.filterTabTextActive
              ]}>
                {filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {incidents.length === 0 ? (
          <View style={styles.noIncidents}>
            <AlertTriangle size={48} color="#6B7280" />
            <Text style={styles.noIncidentsText}>No incidents found</Text>
            <Text style={styles.noIncidentsSubtext}>
              {filter === 'all' ? 'All clear in your area' : `No ${filter} severity incidents`}
            </Text>
          </View>
        ) : (
          <View style={styles.incidentsList}>
            {incidents.map((incident) => (
              <TouchableOpacity key={incident.id} style={styles.incidentCard}>
                <View style={styles.incidentHeader}>
                  <View style={styles.incidentLeft}>
                    <View style={[
                      styles.severityIndicator,
                      { backgroundColor: getSeverityColor(incident.severity) }
                    ]} />
                    <Text style={styles.incidentType}>
                      {incident.incident_type.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.incidentRight}>
                    <Text style={[
                      styles.statusBadge,
                      { color: getStatusColor(incident.status) }
                    ]}>
                      {incident.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <Text style={styles.incidentLocation}>
                  📍 {incident.location_name || incident.camera_location || 'Unknown location'}
                </Text>

                {incident.description && (
                  <Text style={styles.incidentDescription} numberOfLines={2}>
                    {incident.description}
                  </Text>
                )}

                <View style={styles.incidentFooter}>
                  <View style={styles.incidentMeta}>
                    <Calendar size={12} color="#6B7280" />
                    <Text style={styles.incidentTime}>
                      {new Date(incident.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  
                  <View style={styles.incidentActions}>
                    {incident.detection_method && (
                      <Text style={styles.detectionMethod}>
                        Via {incident.detection_method.replace('_', ' ')}
                      </Text>
                    )}
                    {incident.confidence_score && (
                      <Text style={styles.confidenceScore}>
                        {Math.round(incident.confidence_score * 100)}%
                      </Text>
                    )}
                  </View>
                </View>

                {incident.camera_name && (
                  <View style={styles.cameraInfo}>
                    <Eye size={12} color="#6B7280" />
                    <Text style={styles.cameraText}>{incident.camera_name}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111111',
    marginLeft: 8,
  },
  reportButton: {
    backgroundColor: '#FF5224',
    padding: 8,
    borderRadius: 8,
  },
  filterContainer: {
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterScroll: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  filterTabActive: {
    backgroundColor: '#FF5224',
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  filterTabTextActive: {
    color: '#FFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  noIncidents: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    marginBottom: 20,
  },
  noIncidentsText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  noIncidentsSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  incidentsList: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    overflow: 'hidden',
  },
  incidentCard: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  incidentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  incidentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  severityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  incidentType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111111',
    flex: 1,
  },
  incidentRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  incidentLocation: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  incidentDescription: {
    fontSize: 12,
    color: '#4B5563',
    marginBottom: 8,
    lineHeight: 16,
  },
  incidentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  incidentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  incidentTime: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  incidentActions: {
    alignItems: 'flex-end',
  },
  detectionMethod: {
    fontSize: 10,
    color: '#9CA3AF',
    textTransform: 'capitalize',
  },
  confidenceScore: {
    fontSize: 10,
    color: '#059669',
    fontWeight: '500',
  },
  cameraInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  cameraText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
});