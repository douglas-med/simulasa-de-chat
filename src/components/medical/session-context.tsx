import { createContext, useContext, useState, type ReactNode } from 'react';
export type Session = { id:string; name:string; environment:string; date:string; duration:string; score:number | null };
const SessionContext=createContext<{sessions:Session[]; addSession:(session:Session)=>void}>({sessions:[],addSession:()=>{}});
export function SessionProvider({children}:{children:ReactNode}) { const [sessions,setSessions]=useState<Session[]>([]); return <SessionContext.Provider value={{sessions,addSession:(session)=>setSessions(previous=>[session,...previous])}}>{children}</SessionContext.Provider>; }
export function useSessions(){return useContext(SessionContext);}
