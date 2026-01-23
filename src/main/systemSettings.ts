// import koffi from 'koffi' <--- Desativado

// const user32 = koffi.load('user32.dll')
// const SystemParametersInfo = user32.func('SystemParametersInfoA', 'bool', ['uint', 'uint', 'void *', 'uint'])

// const SPI_GETMOUSESPEED = 0x0070

export async function getSystemMouseSpeed(): Promise<number> {
  // Safe Mode: Return default Windows speed (10)
  return 10
  
  /*
  const speed = [0]
  const success = SystemParametersInfo(SPI_GETMOUSESPEED, 0, speed, 0)
  if (success) {
      return speed[0]
  }
  return 10
  */
}
