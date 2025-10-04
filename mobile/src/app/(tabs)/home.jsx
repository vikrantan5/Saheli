import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Animated,
  ScrollView,
  RefreshControl,
  Vibration,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Location from "expo-location";
import {
  Shield,
  AlertTriangle,
  MapPin,
  Users,
  Phone,
  Camera,
} from "lucide-react-native";
import useUpload from "@/utils/useUpload";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [location, setLocation] = useState(null);
  const [isEmergency, setIsEmergency] = useState(false);
  const [loading, setLoading] = useState(false);
  const [nearbyIncidents, setNearbyIncidents] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [upload] = useUpload();

  // Animation values
  const panicAnimation = useRef(new Animated.Value(1)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    requestLocationPermission();
    fetchNearbyIncidents();
  }, []);

  // Start pulse animation for panic button
  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();

    return () => pulseLoop.stop();
  }, []);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
      } else {
        Alert.alert(
          "Location Permission Required",
          "Please enable location access for emergency features to work properly.",
          [{ text: "OK" }],
        );
      }
    } catch (error) {
      console.error("Error requesting location permission:", error);
    }
  };

  const fetchNearbyIncidents = async () => {
    try {
      const response = await fetch("/api/incidents?limit=5");
      if (response.ok) {
        const data = await response.json();
        setNearbyIncidents(data.incidents || []);
      }
    } catch (error) {
      console.error("Error fetching nearby incidents:", error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNearbyIncidents();
    if (location) {
      await requestLocationPermission();
    }
    setRefreshing(false);
  };

  const handlePanicPress = () => {
    Alert.alert(
      "Emergency Alert",
      "Are you in immediate danger? This will alert authorities and your emergency contacts.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "YES - EMERGENCY",
          style: "destructive",
          onPress: activatePanicButton,
        },
      ],
    );
  };

  const activatePanicButton = async () => {
    try {
      setLoading(true);
      setIsEmergency(true);

      // Vibrate device
      if (Platform.OS === "ios") {
        Vibration.vibrate([500, 200, 500]);
      } else {
        Vibration.vibrate(1000);
      }

      // Animate panic button
      Animated.sequence([
        Animated.timing(panicAnimation, {
          toValue: 0.8,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(panicAnimation, {
          toValue: 1.2,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(panicAnimation, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();

      // Get current location
      let currentLocation = location;
      if (!currentLocation) {
        try {
          currentLocation = await Location.getCurrentPositionAsync({});
          setLocation(currentLocation);
        } catch (locationError) {
          console.error("Could not get location:", locationError);
        }
      }

      // Create emergency incident
      const incidentData = {
        incident_type: "emergency_panic",
        severity: "critical",
        detection_method: "panic_button",
        description:
          "Emergency panic button activated - immediate assistance required",
        latitude: currentLocation?.coords?.latitude,
        longitude: currentLocation?.coords?.longitude,
        location_name: "Mobile user location",
        metadata: {
          user_agent: Platform.OS,
          timestamp: new Date().toISOString(),
          location_accuracy: currentLocation?.coords?.accuracy,
        },
      };

      const response = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(incidentData),
      });

      if (response.ok) {
        const result = await response.json();

        Alert.alert(
          "🚨 Emergency Alert Sent",
          "Authorities have been notified. Stay calm and stay safe. Help is on the way.",
          [
            {
              text: "I'm Safe Now",
              onPress: () => handleEmergencyResolved(result.incident.id),
            },
            {
              text: "Still in Danger",
              style: "destructive",
              onPress: () =>
                Alert.alert(
                  "Stay Safe",
                  "Continue to stay in a safe location. Authorities are responding.",
                ),
            },
          ],
        );
      } else {
        throw new Error("Failed to send emergency alert");
      }
    } catch (error) {
      console.error("Error activating panic button:", error);
      Alert.alert(
        "Error",
        "Could not send emergency alert. Please try calling emergency services directly.",
        [
          {
            text: "Call 911",
            onPress: () =>
              Alert.alert(
                "Call 911",
                "Please call emergency services immediately.",
              ),
          },
          { text: "Try Again", onPress: activatePanicButton },
        ],
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEmergencyResolved = async (incidentId) => {
    try {
      await fetch(`/api/incidents/${incidentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "resolved",
          description: "User reported safe - emergency resolved",
        }),
      });
      setIsEmergency(false);
      await fetchNearbyIncidents();
    } catch (error) {
      console.error("Error resolving emergency:", error);
    }
  };

  const getSafetyStatus = () => {
    const criticalIncidents = nearbyIncidents.filter(
      (i) => i.severity === "critical",
    ).length;
    const highIncidents = nearbyIncidents.filter(
      (i) => i.severity === "high",
    ).length;

    if (criticalIncidents > 0) {
      return { status: "High Alert", color: "#DC2626", icon: "🚨" };
    } else if (highIncidents > 0) {
      return { status: "Caution", color: "#D97706", icon: "⚠️" };
    } else {
      return { status: "Safe", color: "#059669", icon: "✅" };
    }
  };

  const safetyStatus = getSafetyStatus();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.logoContainer}>
              <Shield size={28} color="#FF5224" />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Sakhi</Text>
              <Text style={styles.headerSubtitle}>Personal Safety</Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: safetyStatus.color },
            ]}
          >
            <Text style={styles.statusText}>
              {safetyStatus.icon} {safetyStatus.status}
            </Text>
          </View>
        </View>

        {/* Emergency Panic Button */}
        <View style={styles.panicSection}>
          <Text style={styles.sectionTitle}>Emergency Help</Text>
          <Text style={styles.sectionSubtitle}>
            Press and hold for immediate assistance
          </Text>

          <Animated.View
            style={[
              styles.panicButtonContainer,
              {
                transform: [
                  { scale: Animated.multiply(panicAnimation, pulseAnimation) },
                ],
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.panicButton,
                isEmergency && styles.panicButtonActive,
                loading && styles.panicButtonLoading,
              ]}
              onPress={handlePanicPress}
              disabled={loading}
              activeOpacity={0.8}
            >
              <View style={styles.panicButtonInner}>
                <Text style={styles.panicButtonText}>
                  {loading ? "SENDING..." : "PANIC"}
                </Text>
                <Text style={styles.panicButtonSubtext}>Emergency</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>

          <View style={styles.actionGrid}>
            <TouchableOpacity style={styles.actionButton}>
              <View style={styles.actionIcon}>
                <Camera size={24} color="#0066FF" />
              </View>
              <Text style={styles.actionText}>Report Incident</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <View style={styles.actionIcon}>
                <MapPin size={24} color="#0066FF" />
              </View>
              <Text style={styles.actionText}>Safe Routes</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <View style={styles.actionIcon}>
                <Users size={24} color="#0066FF" />
              </View>
              <Text style={styles.actionText}>Emergency Contacts</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <View style={styles.actionIcon}>
                <Phone size={24} color="#0066FF" />
              </View>
              <Text style={styles.actionText}>Call for Help</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.recentActivity}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>

          {nearbyIncidents.length === 0 ? (
            <View style={styles.noActivity}>
              <Text style={styles.noActivityText}>
                No recent incidents in your area
              </Text>
              <Text style={styles.noActivitySubtext}>Stay safe and aware</Text>
            </View>
          ) : (
            <View style={styles.incidentsList}>
              {nearbyIncidents.slice(0, 3).map((incident) => (
                <View key={incident.id} style={styles.incidentItem}>
                  <View style={styles.incidentHeader}>
                    <View
                      style={[
                        styles.severityBadge,
                        {
                          backgroundColor:
                            incident.severity === "critical"
                              ? "#DC2626"
                              : incident.severity === "high"
                                ? "#D97706"
                                : incident.severity === "medium"
                                  ? "#CA8A04"
                                  : "#059669",
                        },
                      ]}
                    >
                      <Text style={styles.severityText}>
                        {incident.severity.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.incidentTime}>
                      {new Date(incident.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text style={styles.incidentType}>
                    {incident.incident_type.replace("_", " ").toUpperCase()}
                  </Text>
                  <Text style={styles.incidentLocation}>
                    📍 {incident.location_name || "Unknown location"}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Safety Tips */}
        <View style={styles.safetyTips}>
          <Text style={styles.sectionTitle}>Safety Tips</Text>
          <View style={styles.tipCard}>
            <Text style={styles.tipText}>
              💡 Keep your emergency contacts updated and share your location
              with trusted friends when traveling alone.
            </Text>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
    paddingVertical: 10,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoContainer: {
    width: 40,
    height: 40,
    backgroundColor: "#FFF",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111111",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#667085",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "600",
  },
  panicSection: {
    alignItems: "center",
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111111",
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#667085",
    textAlign: "center",
    marginBottom: 30,
  },
  panicButtonContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  panicButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  panicButtonActive: {
    backgroundColor: "#991B1B",
  },
  panicButtonLoading: {
    backgroundColor: "#7F1D1D",
  },
  panicButtonInner: {
    alignItems: "center",
  },
  panicButtonText: {
    color: "#FFF",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
  },
  panicButtonSubtext: {
    color: "#FFF",
    fontSize: 12,
    opacity: 0.9,
  },
  quickActions: {
    marginBottom: 30,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  actionButton: {
    width: "48%",
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F0F4FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  actionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111111",
    textAlign: "center",
  },
  recentActivity: {
    marginBottom: 30,
  },
  noActivity: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
  },
  noActivityText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#059669",
    marginBottom: 4,
  },
  noActivitySubtext: {
    fontSize: 14,
    color: "#667085",
  },
  incidentsList: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    overflow: "hidden",
  },
  incidentItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  incidentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  severityText: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "bold",
  },
  incidentTime: {
    fontSize: 12,
    color: "#667085",
  },
  incidentType: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111111",
    marginBottom: 4,
  },
  incidentLocation: {
    fontSize: 12,
    color: "#667085",
  },
  safetyTips: {
    marginBottom: 20,
  },
  tipCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#0066FF",
  },
  tipText: {
    fontSize: 14,
    color: "#111111",
    lineHeight: 20,
  },
});
