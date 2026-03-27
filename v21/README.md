# ngx-mp-payments — Angular 21 Workspace

Este directorio (`v21/`) contiene el workspace de **Angular 21** para la librería **ngx-mp-payments**, una integración moderna con [Mercado Pago](https://www.mercadopago.com/) para aplicaciones Angular.

> **Nota:** El repositorio raíz `ngx-mp-payments` puede contener múltiples carpetas versionadas (por ejemplo, `v21/`, `v22/`, etc.), cada una con el workspace adaptado a una versión mayor de Angular. Esta carpeta corresponde a **Angular ^21.0.0**.

---

## 📁 Estructura del Proyecto

```
v21/
├── projects/
│   ├── ngx-mercadopago/     # 📦 Librería publicable (ngx-mp-payments)
│   │   ├── src/lib/         #    Componentes, servicios y modelos
│   │   ├── package.json     #    Metadatos de la librería en npm
│   │   └── README.md        #    📖 Documentación completa de uso
│   └── demo-app/            # 🖥️  Aplicación de demostración
│       └── src/             #    Páginas de ejemplo (Checkout Bricks, Checkout Pro, etc.)
├── examples/
│   └── backend/             # 🔧 Servidor Node.js de ejemplo para procesar pagos
├── angular.json             # Configuración del workspace Angular CLI
├── package.json             # Dependencias del workspace
└── tsconfig.json            # Configuración base de TypeScript
```

---

## ⚙️ Requisitos

| Requisito | Versión |
|---|---|
| **Angular** | `^21.0.0` |
| **Node.js** | `18.x` o superior |
| **npm** | `9.x` o superior |
| **Angular CLI** | `^21.2.2` |
| **TypeScript** | `~5.9.2` |

---

## 🚀 Inicio Rápido

### 1. Instalar dependencias

```bash
cd v21
npm install
```

### 2. Compilar la librería

```bash
npm run build
```

Esto compilará la librería `ngx-mp-payments` y generará los artefactos en `dist/ngx-mp-payments/`.

Para compilar en modo producción:

```bash
npm run build:prod
```

### 3. Ejecutar la aplicación de demostración

```bash
npm start
```

Abre tu navegador en `http://localhost:4200/`. La app se recargará automáticamente al modificar archivos fuente.

### 4. Ejecutar el backend de ejemplo

```bash
cd examples/backend
npm install
npm start
```

---

## 🧪 Tests

Ejecutar los tests unitarios de la librería con [Vitest](https://vitest.dev/):

```bash
npm test
```

Para ejecución en CI (sin watch):

```bash
npm run test:ci
```

---

## 📦 Publicar la librería

1. Compila en modo producción:

```bash
npm run build:prod
```

2. Publica en npm:

```bash
npm run publish:lib
```

---

## 📖 Documentación de Uso

La documentación completa de la librería (instalación, configuración, componentes, servicios, modelos y ejemplos) se encuentra en:

👉 **[projects/ngx-mercadopago/README.md](projects/ngx-mercadopago/README.md)**

---

## 🛠️ Scripts Disponibles

| Script | Descripción |
|---|---|
| `npm start` | Sirve la app de demostración en `localhost:4200` |
| `npm run build` | Compila la librería (desarrollo) |
| `npm run build:prod` | Compila la librería (producción) |
| `npm run build:demo` | Compila la app de demostración |
| `npm run watch` | Compila la librería en modo watch |
| `npm test` | Ejecuta tests unitarios |
| `npm run test:ci` | Ejecuta tests (CI, sin watch) |

---

## 📚 Recursos Adicionales

- [Documentación de Angular CLI](https://angular.dev/tools/cli)
- [Panel de desarrolladores de Mercado Pago](https://www.mercadopago.com/developers/panel/app)
- [SDK JS de Mercado Pago](https://github.com/mercadopago/sdk-js)
