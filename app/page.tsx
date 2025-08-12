"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Calendar, Download, Menu, Minus, Plus, Trash2, X } from "lucide-react"
import * as XLSX from "xlsx"

type SalesData = {
  "10x12": number
  "10x15": number
  "10x15-frame": number
  "13x18": number
  "13x18-frame": number
  A5: number
  "A5-frame": number
  A4: number
  "A4-frame": number
  additionalPrice: number
}

type DayData = {
  id: string
  date: string
  displayName: string
  sales: SalesData
  totalItems: number
  totalValue: number
  createdAt: string
}

const PHOTO_SIZES = [
  { id: "10x12", label: "10x12", price: 400, img: "/mario.png" },
  { id: "10x15", label: "10x15", price: 500, img: "/mario.png" },
  { id: "13x18", label: "13x18", price: 600, img: "/mario.png" },
  { id: "A5", label: "A5", price: 800, img: "/mario.png" },
  { id: "A4", label: "A4", price: 1000, img: "/mario.png" },
]

const FRAMED_SIZES = [
  { id: "10x15-frame", label: "10x15-frame", price: 800, img: "/mario.png" },
  { id: "13x18-frame", label: "13x18-frame", price: 1000, img: "/mario.png" },
  { id: "A5-frame", label: "A5-frame", price: 1400, img: "/mario.png" },
  { id: "A4-frame", label: "A4-frame", price: 1600, img: "/mario.png" },
]

const ALL_SIZES = [...PHOTO_SIZES, ...FRAMED_SIZES]

const loadFromLocalStorage = (): DayData[] => {
  const data = localStorage.getItem("days")
  return data ? JSON.parse(data) : []
}

const loadCurrentDayId = (): string | null => {
  return localStorage.getItem("currentDayId")
}

const saveToLocalStorage = (days: DayData[]) => {
  localStorage.setItem("days", JSON.stringify(days))
}

const saveCurrentDayId = (dayId: string) => {
  localStorage.setItem("currentDayId", dayId)
}

const getCurrentDay = (days: DayData[], currentDayId: string): DayData | undefined => {
  return days.find((day) => day.id === currentDayId)
}

export default function PhotoSalesApp() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [days, setDays] = useState<DayData[]>([])
  const [currentDayId, setCurrentDayId] = useState<string | null>(null)
  const [tempAdditionalPriceInput, setTempAdditionalPriceInput] = useState<string>("")

  const currentSales =
    days.find((d) => d.id === currentDayId)?.sales || {
      "10x12": 0,
      "10x15": 0,
      "10x15-frame": 0,
      "13x18": 0,
      "13x18-frame": 0,
      A5: 0,
      "A5-frame": 0,
      A4: 0,
      "A4-frame": 0,
      additionalPrice: 0,
    }

  useEffect(() => {
    const loadedDays = loadFromLocalStorage()
    const loadedCurrentDayId = loadCurrentDayId()

    if (loadedDays.length > 0) {
      setDays(loadedDays)
      if (loadedCurrentDayId && loadedDays.some((d) => d.id === loadedCurrentDayId)) {
        setCurrentDayId(loadedCurrentDayId)
      } else {
        const firstDay = loadedDays[0]
        setCurrentDayId(firstDay.id)
        saveCurrentDayId(firstDay.id)
      }
    } else {
      createNewDay()
    }
    setIsLoading(false)
  }, [])

  const saveDayData = (dayId: string, sales: SalesData) => {
    const totalItems = calculateTotalItems(sales)
    const totalValue = calculateTotalValue(sales)
    const updatedDays = days.map((day) =>
      day.id === dayId ? { ...day, sales, totalItems, totalValue } : day
    )
    setDays(updatedDays)
    saveToLocalStorage(updatedDays)
  }

  const updateQuantity = (key: keyof SalesData, increment: number) => {
    if (!currentDayId) return
    const newSales = { ...currentSales }
    const currentQuantity = newSales[key] || 0
    newSales[key] = Math.max(0, currentQuantity + increment)
    saveDayData(currentDayId, newSales)
  }

  const createNewDay = () => {
    const now = new Date()
    const dateStr = now.toISOString().split("T")[0]
    const timeStr = now.toLocaleTimeString("en-US", { hour12: false })

    const dayId = `day_${Date.now()}`
    const initialSales: SalesData = {
      "10x12": 0,
      "10x15": 0,
      "10x15-frame": 0,
      "13x18": 0,
      "13x18-frame": 0,
      A5: 0,
      "A5-frame": 0,
      A4: 0,
      "A4-frame": 0,
      additionalPrice: 0,
    }

    const newDay: DayData = {
      id: dayId,
      date: dateStr,
      displayName: `${dateStr} (${timeStr})`,
      sales: initialSales,
      totalItems: 0,
      totalValue: 0,
      createdAt: now.toISOString(),
    }

    const updatedDays = [newDay, ...days]
    setDays(updatedDays)
    setCurrentDayId(dayId)
    saveToLocalStorage(updatedDays)
    saveCurrentDayId(dayId)
    setIsMobileSidebarOpen(false)
  }

  const switchToDay = (dayId: string) => {
    setCurrentDayId(dayId)
    saveCurrentDayId(dayId)
    setIsMobileSidebarOpen(false)
  }

  const deleteDay = (dayId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const updatedDays = days.filter((day) => day.id !== dayId)
    setDays(updatedDays)
    saveToLocalStorage(updatedDays)

    if (currentDayId === dayId) {
      if (updatedDays.length > 0) {
        const firstDay = updatedDays[0]
        setCurrentDayId(firstDay.id)
        saveCurrentDayId(firstDay.id)
      } else {
        setCurrentDayId(null)
        localStorage.removeItem("currentDayId")
        createNewDay()
      }
    }
  }

  const calculateTotalItems = (sales: SalesData) => {
    // Exclude additionalPrice from total items count
    const { additionalPrice, ...restSales } = sales;
    return Object.values(restSales).reduce((total, quantity) => total + (quantity || 0), 0)
  }

  const calculateTotalValue = (sales: SalesData) => {
    const salesTotal = ALL_SIZES.reduce((total, size) => {
      const quantity = sales[size.id as keyof SalesData] || 0
      return total + quantity * size.price
    }, 0)
    return salesTotal + (sales.additionalPrice || 0)
  }

  const exportToExcel = () => {
    const dayToExport = currentDay
    if (!dayToExport) return

    const dataForSheet = ALL_SIZES.map((size) => ({
      "Photo Size": size.label,
      Quantity: dayToExport.sales[size.id as keyof SalesData] || 0,
      "Unit Price": size.price,
      "Total Price": (dayToExport.sales[size.id as keyof SalesData] || 0) * size.price,
    }))

    dataForSheet.push({
      "Photo Size": "Additional Price",
      Quantity: 1,
      "Unit Price": dayToExport.sales.additionalPrice || 0,
      "Total Price": dayToExport.sales.additionalPrice || 0,
    })

    const totals = [
      {
        "Photo Size": "TOTAL",
        Quantity: dayToExport.totalItems,
        "Unit Price": "",
        "Total Price": dayToExport.totalValue,
      },
    ]

    const finalData = [...dataForSheet, ...totals]

    const worksheet = XLSX.utils.json_to_sheet(finalData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, `Sales ${dayToExport.date}`)
    XLSX.writeFile(workbook, `sales_${dayToExport.date}.xlsx`)
  }

  const resetCurrentDay = () => {
    if (!currentDayId) return
    const initialSales: SalesData = {
      "10x12": 0,
      "10x15": 0,
      "10x15-frame": 0,
      "13x18": 0,
      "13x18-frame": 0,
      A5: 0,
      "A5-frame": 0,
      A4: 0,
      "A4-frame": 0,
      additionalPrice: 0,
    }
    saveDayData(currentDayId, initialSales)
  }

  const handleAdditionalPriceInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTempAdditionalPriceInput(e.target.value)
  }

  const handleAddAdditionalPrice = () => {
    if (!currentDayId) return
    const priceToAdd = parseFloat(tempAdditionalPriceInput) || 0
    const newSales = { ...currentSales }
    newSales.additionalPrice = (newSales.additionalPrice || 0) + priceToAdd
    saveDayData(currentDayId, newSales)
    setTempAdditionalPriceInput("") // Clear the input after adding
  }

  const currentDay = currentDayId ? getCurrentDay(days, currentDayId) : null

  if (isLoading) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your sales data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50 relative">
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <div
        className={`
        ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        fixed lg:relative z-50 lg:z-auto
        w-80 lg:w-80 h-full
        bg-white border-r border-gray-200 
        flex flex-col
        transition-transform duration-300 ease-in-out
        shadow-xl lg:shadow-none
      `}
      >
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Sales Days</h2>
          <Button variant="ghost" size="sm" onClick={() => setIsMobileSidebarOpen(false)} className="p-2">
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-4 border-b border-gray-200">
          <Button onClick={createNewDay} className="w-full bg-blue-600 hover:bg-blue-700 shadow-sm">
            <Plus className="w-4 h-4 mr-2" />
            New Day
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-2">
            <h3 className="text-sm font-medium text-gray-500 px-2 py-1">Sales Days</h3>
          </div>

          {days.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              <Calendar className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">No sales days yet</p>
              <p className="text-xs text-gray-400">Create your first day to get started</p>
            </div>
          ) : (
            days.map((day) => (
              <div
                key={day.id}
                className={`group relative mx-2 mb-2 rounded-lg border transition-all duration-200 ${
                  currentDayId === day.id
                    ? "bg-blue-50 border-blue-200 shadow-sm ring-1 ring-blue-200"
                    : "bg-white border-gray-200 hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm"
                }`}
              >
                <button onClick={() => switchToDay(day.id)} className="w-full p-3 text-left rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="font-medium text-gray-900 text-sm">{day.date}</span>
                      </div>
                      <div className="text-xs text-gray-500 mb-2">
                        Created:{" "}
                        {new Date(day.createdAt).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">{day.totalItems} items</span>
                        <span className="font-medium text-green-600">{day.totalValue.toLocaleString()} DA</span>
                      </div>
                    </div>
                  </div>
                </button>

                {days.length > 1 && (
                  <button
                    onClick={(e) => deleteDay(day.id, e)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded"
                    title="Delete day"
                  >
                    <Trash2 className="w-3 h-3 text-red-500" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
        <div className="p-4 text-center text-gray-500 text-sm border-t border-gray-200">
          Made by Nadjib Bureu
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <div className="bg-white border-b border-gray-200 px-4 lg:px-6 py-4 flex justify-between items-center shadow-sm">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setIsMobileSidebarOpen(true)} className="lg:hidden p-2">
              <Menu className="w-5 h-5" />
            </Button>

            <div className="flex items-center">
              {/* Placeholder for Mario face image - replace with actual image if available */}
              {/* <img src="/mario-face.png" alt="Mario Face" className="h-8 w-auto mr-2" /> */}
              <span className="text-2xl font-bold text-red-600 mr-2">HAPPY</span>
              <span className="text-2xl font-bold text-blue-600">MARIO</span>
            </div>

            <div>
              <h1 className="text-lg lg:text-xl font-semibold text-gray-900">
                {currentDay ? currentDay.displayName : "Select a day"}
              </h1>
              {currentDay && (
                <p className="text-xs lg:text-sm text-gray-500 mt-1">
                  {currentDay.totalItems} items • Created {new Date(currentDay.createdAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs lg:text-sm text-gray-500">Total Price</div>
            <div className="text-xl lg:text-2xl font-bold text-green-600">
              {(currentDay?.totalValue || 0).toLocaleString()} DA
            </div>
          </div>
        </div>

        <div className="flex-1 p-4 lg:p-6 overflow-y-auto">
          {!currentDay ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No day selected</h3>
                <p className="text-gray-500 mb-4">
                  Select a day from the sidebar or create a new one to start tracking sales
                </p>
                <Button onClick={createNewDay} className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Create New Day
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                  <h2 className="text-lg lg:text-xl font-semibold text-gray-900">Photos without frames</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
                  {PHOTO_SIZES.map((size) => (
                    <Card
                      key={size.id}
                      className="group hover:shadow-lg hover:-translate-y-1 transition-all duration-200 border-gray-200 hover:border-blue-300"
                    >
                      <CardContent className="p-4 lg:p-5">
                        <div className="relative aspect-[4/3] bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl mb-4 overflow-hidden shadow-inner">
                          <img
                            src={size.img}
                            alt={`${size.label} photo`}
                            className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform duration-200"
                          />
                          {currentSales[size.id as keyof SalesData] > 0 && (
                            <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                              {currentSales[size.id as keyof SalesData]}
                            </div>
                          )}
                        </div>
                        <div className="text-center space-y-3">
                          <div>
                            <h3 className="font-semibold text-gray-900 text-base lg:text-lg">{size.label}</h3>
                            <p className="text-blue-600 font-bold text-base lg:text-lg">
                              {size.price.toLocaleString()} DA
                            </p>
                          </div>
                          <div className="flex items-center justify-center gap-3">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateQuantity(size.id as keyof SalesData, -1)}
                              disabled={(currentSales[size.id as keyof SalesData] || 0) === 0}
                              className="h-9 w-9 p-0 hover:bg-red-50 hover:border-red-300 hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <div className="bg-gray-50 px-3 lg:px-4 py-2 rounded-lg min-w-[2.5rem] lg:min-w-[3rem] text-center">
                              <span className="font-bold text-base lg:text-lg text-gray-900">
                                {currentSales[size.id as keyof SalesData] || 0}
                              </span>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateQuantity(size.id as keyof SalesData, 1)}
                              className="h-9 w-9 p-0 hover:bg-green-50 hover:border-green-300 hover:text-green-600 transition-colors touch-manipulation"
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                          {(currentSales[size.id as keyof SalesData] || 0) > 0 && (
                            <div className="text-xs lg:text-sm text-gray-600 bg-green-50 px-3 py-1 rounded-full">
                              Subtotal: {((currentSales[size.id as keyof SalesData] || 0) * size.price).toLocaleString()} DA
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-1 h-6 bg-green-600 rounded-full"></div>
                  <h2 className="text-lg lg:text-xl font-semibold text-gray-900">Photos with frames</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
                  {FRAMED_SIZES.map((size) => (
                    <Card
                      key={size.id}
                      className="group hover:shadow-lg hover:-translate-y-1 transition-all duration-200 border-gray-200 hover:border-green-300"
                    >
                      <CardContent className="p-4 lg:p-5">
                        <div className="relative aspect-[4/3] bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl mb-4 overflow-hidden shadow-inner">
                          <img
                            src={size.img}
                            alt={`${size.label} photo`}
                            className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform duration-200"
                          />
                          {(currentSales[size.id as keyof SalesData] || 0) > 0 && (
                            <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                              {currentSales[size.id as keyof SalesData]}
                            </div>
                          )}
                          <div className="absolute bottom-2 left-2 bg-amber-600 text-white text-xs font-medium px-2 py-1 rounded-full">
                            Framed
                          </div>
                        </div>
                        <div className="text-center space-y-3">
                          <div>
                            <h3 className="font-semibold text-gray-900 text-base lg:text-lg">{size.label}</h3>
                            <p className="text-green-600 font-bold text-base lg:text-lg">
                              {size.price.toLocaleString()} DA
                            </p>
                          </div>
                          <div className="flex items-center justify-center gap-3">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateQuantity(size.id as keyof SalesData, -1)}
                              disabled={(currentSales[size.id as keyof SalesData] || 0) === 0}
                              className="h-9 w-9 p-0 hover:bg-red-50 hover:border-red-300 hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <div className="bg-gray-50 px-3 lg:px-4 py-2 rounded-lg min-w-[2.5rem] lg:min-w-[3rem] text-center">
                              <span className="font-bold text-base lg:text-lg text-gray-900">
                                {currentSales[size.id as keyof SalesData] || 0}
                              </span>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateQuantity(size.id as keyof SalesData, 1)}
                              className="h-9 w-9 p-0 hover:bg-green-50 hover:border-green-300 hover:text-green-600 transition-colors touch-manipulation"
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                          {(currentSales[size.id as keyof SalesData] || 0) > 0 && (
                            <div className="text-xs lg:text-sm text-gray-600 bg-green-50 px-3 py-1 rounded-full">
                              Subtotal: {((currentSales[size.id as keyof SalesData] || 0) * size.price).toLocaleString()} DA
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="mt-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-1 h-6 bg-purple-600 rounded-full"></div>
                  <h2 className="text-lg lg:text-xl font-semibold text-gray-900">Additional Sales</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
                  <Card className="group hover:shadow-lg hover:-translate-y-1 transition-all duration-200 border-gray-200 hover:border-purple-300">
                    <CardContent className="p-4 lg:p-5">
                      <div className="text-center space-y-3">
                        <div>
                          <h3 className="font-semibold text-gray-900 text-base lg:text-lg">Other Price</h3>
                          <p className="text-purple-600 font-bold text-base lg:text-lg">
                            {(currentSales.additionalPrice || 0).toLocaleString()} DA
                          </p>
                        </div>
                        <div className="flex items-center justify-center gap-3">
                          <input
                            type="number"
                            value={tempAdditionalPriceInput}
                            onChange={handleAdditionalPriceInputChange}
                            className="w-full max-w-[150px] text-center bg-gray-50 px-3 lg:px-4 py-2 rounded-lg font-bold text-base lg:text-lg text-gray-900 border border-gray-300 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-colors"
                            placeholder="Enter amount"
                          />
                          <Button
                            size="sm"
                            onClick={handleAddAdditionalPrice}
                            className="h-9 w-9 p-0 hover:bg-purple-50 hover:border-purple-300 hover:text-purple-600 transition-colors touch-manipulation"
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="bg-white border-t border-gray-200 px-4 lg:px-6 py-4 flex flex-col sm:flex-row gap-3 sm:gap-4 shadow-sm">
          <Button
            variant="outline"
            onClick={exportToExcel}
            disabled={!currentDay || (currentDay?.totalItems || 0) === 0}
            className="flex-1 sm:flex-none hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 bg-transparent disabled:opacity-50"
          >
            <Download className="w-4 h-4 mr-2" />
            Export to Excel
          </Button>
          <Button
            variant="outline"
            onClick={resetCurrentDay}
            disabled={!currentDayId || (currentDay?.totalItems || 0) === 0}
            className="flex-1 sm:flex-none hover:bg-red-50 hover:border-red-300 hover:text-red-600 disabled:opacity-50 bg-transparent"
          >
            Reset Day
          </Button>
        </div>
      </div>
    </div>
  )
}