import React from 'react';
import { IconSettings } from './Icons'; // Corrected path

interface ApiKeyRequiredOverlayProps {
    onOpenSettings: () => void;
    status: 'idle' | 'testing' | 'success' | 'error';
}

const ApiKeyRequiredOverlay: React.FC<ApiKeyRequiredOverlayProps> = ({ onOpenSettings, status }) => {
    const isError = status === 'error';
    
    return (
        <div className="absolute inset-0 bg-gray-900/95 backdrop-blur-sm flex items-center justify-center p-8 z-40">
            <div className="text-center max-w-md bg-gray-800 p-8 rounded-xl shadow-2xl border border-red-500/50">
                <div className="text-red-500 mx-auto mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <h2 className="text-2xl font-bold text-white mb-3">Acesso Bloqueado</h2>
                <p className="text-gray-400 mb-6">
                    Para usar o gerador de thumbnails, você deve fornecer uma chave de API válida do **Google Gemini** (ou Google AI Studio) para geração de imagens.
                </p>
                {isError && (
                    <p className="text-sm text-red-400 font-semibold mb-4">
                        A chave de API atual é inválida ou não foi configurada.
                    </p>
                )}
                <button 
                    onClick={onOpenSettings} 
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-all"
                >
                    <IconSettings /> Abrir Configurações de API
                </button>
            </div>
        </div>
    );
};

export default ApiKeyRequiredOverlay;