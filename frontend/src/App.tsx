import { esquemaSalud } from '@umbral/compartido'
import { useEffect, useState } from 'react'

type EstadoApi = 'comprobando' | 'disponible' | 'no disponible'

// Pantalla provisional del esqueleto: solo comprueba que el frontend llega a la API por el
// mismo origen. Las pantallas del producto llegan en las piezas P4b y P7.
function App() {
  const [estadoApi, setEstadoApi] = useState<EstadoApi>('comprobando')

  useEffect(() => {
    fetch('/v1/salud')
      .then((respuesta) => respuesta.json())
      .then((cuerpo: unknown) => {
        setEstadoApi(
          esquemaSalud.safeParse(cuerpo).success
            ? 'disponible'
            : 'no disponible',
        )
      })
      .catch(() => setEstadoApi('no disponible'))
  }, [])

  return (
    <main>
      <h1>Umbral</h1>
      <p>API: {estadoApi}</p>
    </main>
  )
}

export default App
