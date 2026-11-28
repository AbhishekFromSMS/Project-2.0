import { useEffect } from 'react';
import { BookOpen } from 'lucide-react';
export default function SplashScreen({shopName,shopLocation,isReady,onFinished}) {
  useEffect(()=>{if(isReady)onFinished?.();},[isReady,onFinished]);
  return <div role="status" className="folio-cover"><BookOpen size={36}/><h1>{shopName}</h1><p>{shopLocation}</p></div>;
}
