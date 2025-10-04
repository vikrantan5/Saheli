import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Location from "expo-location";
import {
  MapPin,
  AlertTriangle,
  Shield,
  Eye,
  Navigation,
} from "lucide-react-native";

export default function SafetyMapScreen() {
  const insets = useSafeAreaInsets();
  const [location, setLocation] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [safeZones, setSafeZones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    requestLocationPermission();
    fetchMapData();
  }, []);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
      }
    } catch (error) {
      console.error("Error requesting location permission:", error);
    }
  };

  const fetchMapData = async () => {
    try {
      const [incidentsRes, zonesRes] = await Promise.all([
        fetch("/api/incidents?limit=20"),
        fetch("/api/analytics"),
      ]);

      if (incidentsRes.ok) {
        const incidentsData = await incidentsRes.json();
        setIncidents(incidentsData.incidents || []);
      }

      if (zonesRes.ok) {
        const analyticsData = await zonesRes.json();
        setSafeZones(analyticsData.hotspots || []);
      }
    } catch (error) {
      console.error("Error fetching map data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "critical":
        return "#DC2626";
      case "high":
        return "#D97706";
      case "medium":
        return "#CA8A04";
      case "low":
        return "#059669";
      default:
        return "#6B7280";
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading safety map...</Text>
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
          <MapPin size={24} color="#FF5224" />
          <Text style={styles.headerTitle}>Safety Map</Text>
        </View>
        <TouchableOpacity
          style={styles.locationButton}
          onPress={requestLocationPermission}
        >
          <Navigation size={16} color="#0066FF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
      >
        {/* Map Placeholder */}
        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <MapPin size={48} color="#6B7280" />
            <Text style={styles.mapPlaceholderText}>
              Interactive Safety Map
            </Text>
            <Text style={styles.mapPlaceholderSubtext}>
              Real-time incident locations and safe zones
            </Text>
          </View>

          {/* Map Legend */}
          <View style={styles.mapLegend}>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#DC2626" }]}
              />
              <Text style={styles.legendText}>Critical</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#D97706" }]}
              />
              <Text style={styles.legendText}>High Risk</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: "#059669" }]}
              />
              <Text style={styles.legendText}>Safe Zone</Text>
            </View>
          </View>
        </View>

        {/* Current Location */}
        {location && (
          <View style={styles.locationCard}>
            <View style={styles.locationHeader}>
              <Shield size={20} color="#059669" />
              <Text style={styles.locationTitle}>Your Location</Text>
            </View>
            <Text style={styles.locationCoords}>
              📍 {location.coords.latitude.toFixed(6)},{" "}
              {location.coords.longitude.toFixed(6)}
            </Text>
            <Text style={styles.locationAccuracy}>
              Accuracy: ±{Math.round(location.coords.accuracy)}m
            </Text>
          </View>
        )}

        {/* Nearby Incidents */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Nearby Incidents</Text>
          {incidents.length === 0 ? (
            <View style={styles.noIncidents}>
              <Shield size={32} color="#059669" />
              <Text style={styles.noIncidentsText}>No incidents nearby</Text>
              <Text style={styles.noIncidentsSubtext}>
                Your area is currently safe
              </Text>
            </View>
          ) : (
            <View style={styles.incidentsList}>
              {incidents.slice(0, 5).map((incident) => (
                <View key={incident.id} style={styles.incidentCard}>
                  <View style={styles.incidentHeader}>
                    <View
                      style={[
                        styles.severityIndicator,
                        {
                          backgroundColor: getSeverityColor(incident.severity),
                        },
                      ]}
                    />
                    <Text style={styles.incidentType}>
                      {incident.incident_type.replace("_", " ").toUpperCase()}
                    </Text>
                    <Text style={styles.incidentTime}>
                      {new Date(incident.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text style={styles.incidentLocation}>
                    📍 {incident.location_name || "Unknown location"}
                  </Text>
                  {incident.description && (
                    <Text style={styles.incidentDescription} numberOfLines={2}>
                      {incident.description}
                    </Text>
                  )}
                  <View style={styles.incidentFooter}>
                    <Text
                      style={[
                        styles.incidentStatus,
                        {
                          color:
                            incident.status === "resolved"
                              ? "#059669"
                              : incident.status === "investigating"
                                ? "#D97706"
                                : "#DC2626",
                        },
                      ]}
                    >
                      {incident.status.toUpperCase()}
                    </Text>
                    {incident.confidence_score && (
                      <Text style={styles.confidenceScore}>
                        {Math.round(incident.confidence_score * 100)}%
                        confidence
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Safe Zones / Hotspots */}
        {safeZones.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Area Analysis</Text>
            <View style={styles.zonesList}>
              {safeZones.map((zone, index) => (
                <View key={index} style={styles.zoneCard}>
                  <View style={styles.zoneHeader}>
                    <AlertTriangle size={16} color="#D97706" />
                    <Text style={styles.zoneTitle}>{zone.location}</Text>
                  </View>
                  <Text style={styles.zoneRegion}>{zone.region}</Text>
                  <View style={styles.zoneStats}>
                    <Text style={styles.zoneStat}>
                      {zone.incident_count} incidents
                    </Text>
                    <Text style={styles.zoneStat}>
                      {zone.high_severity_count} high severity
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Safety Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Safety Tips</Text>
          <View style={styles.tipsContainer}>
            <View style={styles.tipCard}>
              <Text style={styles.tipEmoji}>🚶‍♀️</Text>
              <Text style={styles.tipText}>
                Stay on well-lit paths and avoid isolated areas, especially
                during nighttime.
              </Text>
            </View>
            <View style={styles.tipCard}>
              <Text style={styles.tipEmoji}>📱</Text>
              <Text style={styles.tipText}>
                Keep your phone charged and share your location with trusted
                contacts.
              </Text>
            </View>
            <View style={styles.tipCard}>
              <Text style={styles.tipEmoji}>👥</Text>
              <Text style={styles.tipText}>
                Travel in groups when possible, and trust your instincts about
                unsafe situations.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FC",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111111",
    marginLeft: 8,
  },
  locationButton: {
    padding: 8,
    backgroundColor: "#F0F4FF",
    borderRadius: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#6B7280",
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  mapContainer: {
    marginVertical: 20,
    backgroundColor: "#FFF",
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mapPlaceholder: {
    height: 200,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
  },
  mapPlaceholderText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111111",
    marginTop: 8,
  },
  mapPlaceholderSubtext: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  mapLegend: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 12,
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: "#6B7280",
  },
  locationCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111111",
    marginLeft: 8,
  },
  locationCoords: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 4,
  },
  locationAccuracy: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111111",
    marginBottom: 16,
  },
  noIncidents: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
  },
  noIncidentsText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#059669",
    marginTop: 8,
  },
  noIncidentsSubtext: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
  },
  incidentsList: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    overflow: "hidden",
  },
  incidentCard: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  incidentHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  severityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  incidentType: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111111",
    flex: 1,
  },
  incidentTime: {
    fontSize: 12,
    color: "#6B7280",
  },
  incidentLocation: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  incidentDescription: {
    fontSize: 12,
    color: "#4B5563",
    marginBottom: 8,
  },
  incidentFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  incidentStatus: {
    fontSize: 12,
    fontWeight: "600",
  },
  confidenceScore: {
    fontSize: 12,
    color: "#6B7280",
  },
  zonesList: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    overflow: "hidden",
  },
  zoneCard: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  zoneHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  zoneTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111111",
    marginLeft: 8,
  },
  zoneRegion: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 8,
  },
  zoneStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  zoneStat: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  tipsContainer: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  tipEmoji: {
    fontSize: 20,
    marginRight: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: "#4B5563",
    lineHeight: 20,
  },
});
