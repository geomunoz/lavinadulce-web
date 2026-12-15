import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class FirestoreErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="p-5 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-[#3D241C] space-y-2">
          <p className="font-serif text-xl">No se pudo completar la operación</p>
          <p className="text-xs text-[#6D5851] break-words">
            {this.state.message.startsWith('{')
              ? 'Verifica tu sesión de Google y permisos en Firestore.'
              : this.state.message}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="px-4 py-2 rounded-lg bg-white border border-[#C59B5F]/35 text-xs font-semibold text-[#3D241C] cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
