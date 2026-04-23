import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { supabase } from '@/api/supabaseClient'; // Ensure this points to your supabase client file
import { pagesConfig } from '@/pages.config';

export default function NavigationTracker() {
    const location = useLocation();
    const { isAuthenticated, user } = useAuth(); // Assuming useAuth exposes the user object
    const { Pages = {}, mainPage } = pagesConfig;
    const mainPageKey = mainPage ?? Object.keys(Pages)[0];

    // Log user activity when navigating to a page
    useEffect(() => {
        const pathname = location.pathname;
        let pageName;

        if (pathname === '/' || pathname === '') {
            pageName = mainPageKey;
        } else {
            const pathSegment = pathname.replace(/^\//, '').split('/')[0];
            const pageKeys = Object.keys(Pages);
            const matchedKey = pageKeys.find(
                key => key.toLowerCase() === pathSegment.toLowerCase()
            );
            pageName = matchedKey || null;
        }

        // Supabase logging logic
        const logActivity = async () => {
            if (isAuthenticated && pageName && user) {
                try {
                    const { error } = await supabase
                        .from('app_logs') // Ensure you have this table in your Supabase
                        .insert([
                            { 
                                user_id: user.id, 
                                page_name: pageName, 
                                timestamp: new Date().toISOString() 
                            }
                        ]);
                    
                    if (error) console.error("Error logging activity:", error);
                } catch (err) {
                    console.error("Navigation logging failed:", err);
                }
            }
        };

        logActivity();
    }, [location, isAuthenticated, user, Pages, mainPageKey]);

    return null;
}
