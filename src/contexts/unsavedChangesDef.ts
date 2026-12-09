import { createContext, useContext, useEffect } from 'react';

export interface UnsavedChangesContextValue {
    hasUnsavedChanges: boolean;
    setDirty: (key: string, dirty: boolean) => void;
    confirmNavigation: (action: () => void) => void;
}

export const UnsavedChangesContext = createContext<UnsavedChangesContextValue>({
    hasUnsavedChanges: false,
    setDirty: () => {},
    confirmNavigation: (action) => action(),
});

export function useUnsavedChanges() {
    return useContext(UnsavedChangesContext);
}

export function useRegisterUnsavedChanges(key: string, dirty: boolean) {
    const { setDirty } = useUnsavedChanges();
    useEffect(() => {
        setDirty(key, dirty);
        return () => setDirty(key, false);
    }, [key, dirty, setDirty]);
}
