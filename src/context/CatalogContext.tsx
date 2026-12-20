import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_GALLERY_ITEMS,
  INITIAL_MENU_ITEMS,
  INITIAL_TABLES,
} from '../constants.ts';
import { subscribeEvents } from '../lib/api.ts';
import { fetchPublicCatalog } from '../lib/db.ts';
import type {
  Category,
  DiningTable,
  GalleryItem,
  MenuItem,
  RestaurantSettings,
} from '../types.ts';

interface CatalogContextValue {
  settings: RestaurantSettings;
  categories: Category[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  galleryItems: GalleryItem[];
  isInitialized: boolean;
  loading: boolean;
  refreshCatalog: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_SETTINGS);
  const [hasRemoteSettings, setHasRemoteSettings] = useState(false);
  const [remoteCategories, setRemoteCategories] = useState<Category[] | null>(null);
  const [remoteMenu, setRemoteMenu] = useState<MenuItem[] | null>(null);
  const [remoteTables, setRemoteTables] = useState<DiningTable[] | null>(null);
  const [remoteGallery, setRemoteGallery] = useState<GalleryItem[] | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCatalog = useCallback(async () => {
    try {
      const payload = await fetchPublicCatalog();
      setSettings({ ...DEFAULT_SETTINGS, ...payload.settings });
      setHasRemoteSettings(true);
      setRemoteCategories(payload.categories);
      setRemoteMenu(payload.menuItems);
      setRemoteTables(payload.tables);
      setRemoteGallery(payload.galleryItems);
    } catch {
      // Keep last known catalog or bundled defaults on transient network failure.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
    const unsub = subscribeEvents('/api/events/public', (topic) => {
      if (topic === 'catalog') {
        void loadCatalog();
      }
    });
    return unsub;
  }, [loadCatalog]);

  const isInitialized = Boolean(hasRemoteSettings && settings.initialized);

  const categories =
    remoteCategories && (isInitialized || remoteCategories.length > 0)
      ? remoteCategories
      : INITIAL_CATEGORIES;
  const menuItems =
    remoteMenu && (isInitialized || remoteMenu.length > 0) ? remoteMenu : INITIAL_MENU_ITEMS;
  const tables =
    remoteTables && (isInitialized || remoteTables.length > 0) ? remoteTables : INITIAL_TABLES;
  const galleryItems =
    remoteGallery && (isInitialized || remoteGallery.length > 0)
      ? remoteGallery
      : INITIAL_GALLERY_ITEMS;

  return (
    <CatalogContext.Provider
      value={{
        settings,
        categories,
        menuItems,
        tables,
        galleryItems,
        isInitialized,
        loading,
        refreshCatalog: loadCatalog,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
};

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
