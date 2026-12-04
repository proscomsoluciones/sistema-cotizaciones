import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

type NavigationState = {
    /** True cuando Inertia está navegando a otra ruta (GET a otro pathname). */
    isNavigating: boolean;
    /** True cuando Inertia está recargando la misma ruta (filtros, búsqueda, paginación). */
    isFiltering: boolean;
};

/**
 * Escucha los eventos globales de navegación de Inertia para mostrar
 * skeletons tanto en transiciones entre páginas como en filtros/paginación.
 */
export function useNavigationLoading(delayMs = 80): NavigationState {
    const [isNavigating, setIsNavigating] = useState(false);
    const [isFiltering, setIsFiltering] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const clearTimer = () => {
            if (timerRef.current !== null) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
            }
        };

        const stopLoading = () => {
            clearTimer();
            setIsNavigating(false);
            setIsFiltering(false);
        };

        const removeStart = router.on('start', (event) => {
            const visit = event.detail.visit;

            if (visit.method !== 'get' || visit.prefetch) {
                return;
            }

            const samePath = visit.url.pathname === window.location.pathname;

            clearTimer();
            timerRef.current = setTimeout(() => {
                if (samePath) {
                    setIsFiltering(true);
                } else {
                    setIsNavigating(true);
                }
            }, delayMs);
        });

        const removeFinish = router.on('finish', stopLoading);
        const removeError = router.on('error', stopLoading);

        return () => {
            clearTimer();
            removeStart();
            removeFinish();
            removeError();
        };
    }, [delayMs]);

    return { isNavigating, isFiltering };
}
