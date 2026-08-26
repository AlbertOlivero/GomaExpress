export const CATEGORIAS_VEHICULO = [
  { value: "bicicleta", label: "Bicicleta", tipo: "bicicleta" },
  { value: "motocicleta", label: "Motocicleta", tipo: "moto" },
  { value: "automovil", label: "Automóvil", tipo: "carro" },
  { value: "suv_jeepeta", label: "SUV / Jeepeta", tipo: "carro" },
  { value: "pickup_camioneta", label: "Pickup / Camioneta", tipo: "carro" },
  { value: "van_minibus", label: "Van / Minibús", tipo: "carro" },
  { value: "guagua_autobus", label: "Guagua / Autobús", tipo: "carro" },
  { value: "camion_liviano", label: "Camión liviano", tipo: "carro" },
  { value: "camion_pesado", label: "Camión pesado / Cat. 3", tipo: "carro" },
];

export function categoriasParaTipo(tipo) {
  return CATEGORIAS_VEHICULO.filter((c) => c.tipo === tipo);
}
export function labelCategoriaVehiculo(value) {
  return CATEGORIAS_VEHICULO.find((c) => c.value === value)?.label || value || "Sin categoría";
}
export function categoriaDefaultParaTipo(tipo) {
  if (tipo === "moto") return "motocicleta";
  if (tipo === "bicicleta") return "bicicleta";
  return "automovil";
}
export function opcionesAplicaCategorias() {
  return [
    { value: "todos", label: "Todas las categorías" },
    ...CATEGORIAS_VEHICULO.map((c) => ({ value: c.value, label: c.label })),
  ];
}
export function labelAplicaCategoria(value) {
  if (value === "todos") return "Todas las categorías";
  if (value === "ambos") return "Moto + Automóvil";
  if (value === "moto") return "Motocicleta";
  if (value === "carro") return "Vehículo de 4 ruedas";
  return labelCategoriaVehiculo(value);
}
