"use client";

import { useEffect, useState } from "react";

export default function GradePromptPopup() {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Small delay to allow the component to mount before triggering the enter animation
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
    }, 200); // Matches the duration of the transition
  };

  if (!isVisible && isExiting) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 z-40 bg-zinc-950/20 backdrop-blur-sm transition-opacity duration-200 ease-in-out ${
          isVisible && !isExiting ? "opacity-100" : "opacity-0"
        }`} 
        onClick={handleClose}
      />
      
      {/* Popup Container */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        {/* Popup Card */}
        <div 
          className={`relative flex flex-col items-center max-w-sm w-full rounded-[28px] border border-zinc-200/80 bg-white p-8 shadow-2xl pointer-events-auto transition-all duration-200 ease-in-out ${
            isVisible && !isExiting 
              ? "opacity-100 scale-100 translate-y-0" 
              : "opacity-0 scale-95 translate-y-2"
          }`}
        >
          <button 
            onClick={handleClose}
            className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 transition-colors"
            aria-label="إغلاق"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
          
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
              <path d="M12 9v4"></path>
              <path d="M12 17h.01"></path>
            </svg>
          </div>
          
          <h3 className="text-xl font-black text-zinc-900 text-center">
            من فضلك اختر الصف الدراسي أولاً
          </h3>
          <p className="mt-3 text-sm leading-6 text-zinc-500 text-center">
            اختر الصف من المراحل أعلاه لعرض أوراق العمل المتاحة له.
          </p>
          
          <button 
            onClick={handleClose}
            className="mt-8 w-full rounded-xl bg-zinc-900 px-4 py-3 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2"
          >
            حسناً، فهمت
          </button>
        </div>
      </div>
    </>
  );
}
