# Mundo IRE · PC Builder

## Desarrollo local

Instala las dependencias de ambos proyectos:

```powershell
npm install
cd BACKEND
npm install
cd ..
```

Configura `BACKEND/.dev.vars` con las credenciales del Worker. Inicia frontend y backend juntos desde la raíz:

```powershell
npm run dev
```

El comando espera a que el Worker responda en `http://127.0.0.1:8790/health` y después inicia Vite en `http://localhost:3000`. El frontend usa `/api/v1` y Vite lo reenvía al Worker en el puerto `8790`. Puedes comprobar el catálogo en `http://localhost:3000/api/v1/hardware/catalog`: debe devolver JSON con `data`, nunca el HTML de la app.

Si necesitas iniciar los procesos por separado, ejecuta `npm run dev` dentro de `BACKEND` y `npm run dev:frontend` en la raíz. Si el catálogo remoto falla, el builder muestra el motivo y permite reintentar; mientras tanto conserva el catálogo local.

En producción, `.env.production` configura la URL de la API desplegada.
