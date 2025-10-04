import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
  TextInput,
  Modal
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { 
  Users, 
  Plus, 
  Phone, 
  Mail, 
  Edit3, 
  Trash2, 
  UserCheck,
  X,
  Save
} from 'lucide-react-native';
import { useAuth } from '@/utils/auth/useAuth';
import useUser from '@/utils/auth/useUser';

export default function EmergencyContactsScreen() {
  const insets = useSafeAreaInsets();
  const { auth } = useAuth();
  const { data: user, refetch: refetchUser } = useUser();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    relationship: '',
    email: ''
  });

  useEffect(() => {
    if (user) {
      fetchEmergencyContacts();
    }
  }, [user]);

  const fetchEmergencyContacts = async () => {
    try {
      if (!auth) {
        setLoading(false);
        return;
      }

      const response = await fetch('/api/users/profile');
      if (response.ok) {
        const data = await response.json();
        setContacts(data.user?.emergency_contacts || []);
      }
    } catch (error) {
      console.error('Error fetching emergency contacts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchEmergencyContacts();
  };

  const handleAddContact = () => {
    setEditingContact(null);
    setFormData({ name: '', phone: '', relationship: '', email: '' });
    setModalVisible(true);
  };

  const handleEditContact = (contact, index) => {
    setEditingContact(index);
    setFormData({ ...contact });
    setModalVisible(true);
  };

  const handleDeleteContact = (index) => {
    Alert.alert(
      'Delete Contact',
      'Are you sure you want to remove this emergency contact?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            const updatedContacts = contacts.filter((_, i) => i !== index);
            await saveContacts(updatedContacts);
          }
        }
      ]
    );
  };

  const handleSaveContact = async () => {
    // Validation
    if (!formData.name.trim() || !formData.phone.trim()) {
      Alert.alert('Error', 'Name and phone number are required');
      return;
    }

    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    if (!phoneRegex.test(formData.phone.replace(/[\s\-\(\)]/g, ''))) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return;
    }

    let updatedContacts;
    if (editingContact !== null) {
      // Editing existing contact
      updatedContacts = [...contacts];
      updatedContacts[editingContact] = formData;
    } else {
      // Adding new contact
      updatedContacts = [...contacts, formData];
    }

    await saveContacts(updatedContacts);
    setModalVisible(false);
  };

  const saveContacts = async (updatedContacts) => {
    try {
      if (!auth) {
        Alert.alert('Error', 'Please sign in to manage emergency contacts');
        return;
      }

      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emergency_contacts: updatedContacts
        })
      });

      if (response.ok) {
        setContacts(updatedContacts);
        await refetchUser(); // Refresh user data
        Alert.alert('Success', 'Emergency contacts updated successfully');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update contacts');
      }
    } catch (error) {
      console.error('Error saving contacts:', error);
      Alert.alert('Error', 'Failed to save emergency contacts. Please try again.');
    }
  };

  const handleTestContact = (contact) => {
    Alert.alert(
      'Test Emergency Contact',
      `Send a test message to ${contact.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Send SMS', 
          onPress: () => {
            // In a real implementation, this would send an SMS
            Alert.alert('Test Message Sent', `Test message sent to ${contact.name} at ${contact.phone}`);
          }
        },
        { 
          text: 'Call', 
          onPress: () => {
            // In a real implementation, this would initiate a call
            Alert.alert('Calling', `Calling ${contact.name} at ${contact.phone}`);
          }
        }
      ]
    );
  };

  if (!auth) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <View style={styles.signInPrompt}>
          <Users size={48} color="#6B7280" />
          <Text style={styles.signInTitle}>Emergency Contacts</Text>
          <Text style={styles.signInText}>
            Sign in to manage your emergency contacts and stay connected with your safety network.
          </Text>
          <TouchableOpacity style={styles.signInButton}>
            <Text style={styles.signInButtonText}>Sign In</Text>
          </TouchableOpacity>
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
          <Users size={24} color="#FF5224" />
          <Text style={styles.headerTitle}>Emergency Contacts</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleAddContact}>
          <Plus size={16} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>👥 Your Safety Network</Text>
          <Text style={styles.infoText}>
            Add trusted contacts who will be notified immediately when you press the panic button. 
            Keep this list updated with people who can respond quickly in emergencies.
          </Text>
        </View>

        {/* Contacts List */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading contacts...</Text>
          </View>
        ) : contacts.length === 0 ? (
          <View style={styles.noContacts}>
            <UserCheck size={48} color="#6B7280" />
            <Text style={styles.noContactsTitle}>No Emergency Contacts</Text>
            <Text style={styles.noContactsText}>
              Add trusted friends and family who can help you in an emergency.
            </Text>
            <TouchableOpacity style={styles.addFirstButton} onPress={handleAddContact}>
              <Plus size={16} color="#FF5224" />
              <Text style={styles.addFirstButtonText}>Add Your First Contact</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.contactsList}>
            {contacts.map((contact, index) => (
              <View key={index} style={styles.contactCard}>
                <View style={styles.contactHeader}>
                  <View style={styles.contactAvatar}>
                    <Text style={styles.contactInitial}>
                      {contact.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{contact.name}</Text>
                    <Text style={styles.contactRelationship}>
                      {contact.relationship || 'Emergency Contact'}
                    </Text>
                  </View>
                  <View style={styles.contactActions}>
                    <TouchableOpacity 
                      style={styles.actionButton}
                      onPress={() => handleEditContact(contact, index)}
                    >
                      <Edit3 size={16} color="#0066FF" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.actionButton}
                      onPress={() => handleDeleteContact(index)}
                    >
                      <Trash2 size={16} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.contactDetails}>
                  <View style={styles.contactDetail}>
                    <Phone size={14} color="#6B7280" />
                    <Text style={styles.contactDetailText}>{contact.phone}</Text>
                  </View>
                  {contact.email && (
                    <View style={styles.contactDetail}>
                      <Mail size={14} color="#6B7280" />
                      <Text style={styles.contactDetailText}>{contact.email}</Text>
                    </View>
                  )}
                </View>

                <TouchableOpacity 
                  style={styles.testButton}
                  onPress={() => handleTestContact(contact)}
                >
                  <Text style={styles.testButtonText}>Test Contact</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Emergency Tips */}
        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>💡 Emergency Contact Tips</Text>
          <View style={styles.tipsContainer}>
            <Text style={styles.tipText}>
              • Choose contacts who are usually available and can respond quickly
            </Text>
            <Text style={styles.tipText}>
              • Include at least one local contact and one who lives nearby
            </Text>
            <Text style={styles.tipText}>
              • Keep phone numbers updated and test them regularly
            </Text>
            <Text style={styles.tipText}>
              • Consider adding workplace security or building management
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Add/Edit Contact Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingContact !== null ? 'Edit Contact' : 'Add Emergency Contact'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Full Name *</Text>
                <TextInput
                  style={styles.formInput}
                  value={formData.name}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                  placeholder="Enter full name"
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Phone Number *</Text>
                <TextInput
                  style={styles.formInput}
                  value={formData.phone}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, phone: text }))}
                  placeholder="Enter phone number"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Relationship</Text>
                <TextInput
                  style={styles.formInput}
                  value={formData.relationship}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, relationship: text }))}
                  placeholder="e.g., Family, Friend, Colleague"
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Email (Optional)</Text>
                <TextInput
                  style={styles.formInput}
                  value={formData.email}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
                  placeholder="Enter email address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveContact}
              >
                <Save size={16} color="#FFF" />
                <Text style={styles.saveButtonText}>Save Contact</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  addButton: {
    backgroundColor: '#FF5224',
    padding: 8,
    borderRadius: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  signInPrompt: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  signInTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111111',
    marginTop: 16,
    marginBottom: 8,
  },
  signInText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  signInButton: {
    backgroundColor: '#FF5224',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  signInButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#FF5224',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111111',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  noContacts: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    marginBottom: 20,
  },
  noContactsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111111',
    marginTop: 12,
    marginBottom: 8,
  },
  noContactsText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  addFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#FF5224',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addFirstButtonText: {
    color: '#FF5224',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  contactsList: {
    marginBottom: 20,
  },
  contactCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  contactAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF5224',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactInitial: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111111',
    marginBottom: 2,
  },
  contactRelationship: {
    fontSize: 12,
    color: '#6B7280',
  },
  contactActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
  },
  contactDetails: {
    marginBottom: 12,
  },
  contactDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  contactDetailText: {
    fontSize: 14,
    color: '#4B5563',
    marginLeft: 8,
  },
  testButton: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  testButtonText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  tipsSection: {
    marginBottom: 20,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111111',
    marginBottom: 12,
  },
  tipsContainer: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
  },
  tipText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111111',
  },
  modalScroll: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111111',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#FF5224',
    marginLeft: 8,
    flexDirection: 'row',
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});