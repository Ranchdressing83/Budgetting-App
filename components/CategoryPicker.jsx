import { Text } from '@/components/AppText';
import CategoryIcon from '@/components/CategoryIcon';
import { CATEGORIES, CATEGORY_COLORS } from '@/constants/categories';
import { COLORS } from '@/constants/colors';
import React from 'react';
import { Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

// Pass allLabel to offer a "no category" choice, which selects null.
function CategoryList({ selectedCategory, onSelect, onClose, allLabel }) {
  return (
    <ScrollView style={styles.dropdownScrollView}>
      {allLabel && (
        <TouchableOpacity
          style={styles.dropdownItem}
          onPress={() => {
            onSelect(null);
            onClose();
          }}>
          <Text style={[styles.dropdownItemText, !selectedCategory && { fontWeight: '600' }]}>
            {allLabel}
          </Text>
          {!selectedCategory && <Text style={styles.checkmark}>✓</Text>}
        </TouchableOpacity>
      )}
      {CATEGORIES.map((cat) => {
        const isSelected = selectedCategory === cat;
        const categoryColor = CATEGORY_COLORS[cat] || COLORS.gray;

        return (
          <TouchableOpacity
            key={cat}
            style={[
              styles.dropdownItem,
              isSelected && {
                backgroundColor: categoryColor + '20',
                borderLeftWidth: 4,
                borderLeftColor: categoryColor,
              },
            ]}
            onPress={() => {
              onSelect(cat);
              onClose();
            }}>
            <View style={styles.dropdownItemLeft}>
              <CategoryIcon category={cat} size={34} />
              <Text style={[styles.dropdownItemText, isSelected && { fontWeight: '600' }]}>
                {cat}
              </Text>
            </View>
            {isSelected && <Text style={styles.checkmark}>✓</Text>}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export default function CategoryPicker({ visible, selectedCategory, onSelect, onClose, allLabel }) {
  if (!visible) {
    return null;
  }

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webOverlay}>
        <TouchableOpacity style={styles.webBackdrop} activeOpacity={1} onPress={onClose} />
        <View style={styles.dropdownMenu}>
          <CategoryList
            selectedCategory={selectedCategory}
            onSelect={onSelect}
            onClose={onClose}
            allLabel={allLabel}
          />
        </View>
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.dropdownMenu} onStartShouldSetResponder={() => true}>
          <CategoryList
            selectedCategory={selectedCategory}
            onSelect={onSelect}
            onClose={onClose}
            allLabel={allLabel}
          />
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  webOverlay: {
    ...(Platform.OS === 'web'
      ? {
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          zIndex: 1000,
          justifyContent: 'center',
          alignItems: 'center',
        }
      : {}),
  },
  webBackdrop: {
    ...(Platform.OS === 'web'
      ? {
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        }
      : {}),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownMenu: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    width: '80%',
    maxWidth: 420,
    maxHeight: '70%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
    zIndex: 1001,
  },
  dropdownScrollView: {
    maxHeight: 400,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  dropdownItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  dropdownItemText: {
    fontSize: 16,
    color: COLORS.black,
  },
  checkmark: {
    fontSize: 18,
    color: COLORS.accent,
    fontWeight: 'bold',
  },
});
