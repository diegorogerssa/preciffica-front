import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ConfirmModal } from '../components/ConfirmModal';
import { UnsavedChangesContext } from './unsavedChangesDef';

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
    const dirtyKeysRef = useRef<Set<string>>(new Set());
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const pendingActionRef = useRef<(() => void) | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);

    const setDirty = useCallback((key: string, dirty: boolean) => {
        const set = dirtyKeysRef.current;
        const had = set.has(key);
        if (dirty && !had) {
            set.add(key);
            setHasUnsavedChanges(set.size > 0);
        } else if (!dirty && had) {
            set.delete(key);
            setHasUnsavedChanges(set.size > 0);
        }
    }, []);

    useEffect(() => {
        if (!hasUnsavedChanges) return;
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [hasUnsavedChanges]);

    const confirmNavigation = useCallback((action: () => void) => {
        if (dirtyKeysRef.current.size === 0) {
            action();
            return;
        }
        pendingActionRef.current = action;
        setConfirmOpen(true);
    }, []);

    const handleConfirmDiscard = () => {
        dirtyKeysRef.current.clear();
        setHasUnsavedChanges(false);
        setConfirmOpen(false);
        const action = pendingActionRef.current;
        pendingActionRef.current = null;
        action?.();
    };

    const handleCancelDiscard = () => {
        pendingActionRef.current = null;
        setConfirmOpen(false);
    };

    return (
        <UnsavedChangesContext.Provider value={{ hasUnsavedChanges, setDirty, confirmNavigation }}>
            {children}
            <ConfirmModal
                opened={confirmOpen}
                onClose={handleCancelDiscard}
                onConfirm={handleConfirmDiscard}
                title="Alterações não salvas"
                message="Você tem alterações não salvas que serão perdidas se sair agora. Deseja descartar e continuar?"
                confirmLabel="Descartar e sair"
            />
        </UnsavedChangesContext.Provider>
    );
}
