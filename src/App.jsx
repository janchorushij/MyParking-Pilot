import { useState, useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import emailjs from '@emailjs/browser'
import 'leaflet/dist/leaflet.css'

// Initialize EmailJS with your public key
// Get these from https://www.emailjs.com/ after creating an account
const EMAILJS_SERVICE_ID = 'YOUR_SERVICE_ID'  // Replace with your EmailJS service ID
const EMAILJS_TEMPLATE_ID = 'YOUR_TEMPLATE_ID' // Replace with your EmailJS template ID
const EMAILJS_PUBLIC_KEY = 'YOUR_PUBLIC_KEY'   // Replace with your EmailJS public key

// Fix for default marker icons in Leaflet with bundlers
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

// Custom parking marker icon
const parkingIcon = new L.DivIcon({
  className: 'custom-parking-marker',
  html: `<div class="parking-marker-inner"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})

// User location marker icon
const userIcon = new L.DivIcon({
  className: 'custom-user-marker',
  html: `<div class="user-marker-inner"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371 // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

const translations = {
  en: {
    map: 'MAP',
    list: 'LIST',
    help: 'HELP',
    myParking: 'MYPARKING',
    home: 'Home',
    profile: 'Profile',
    yourAccount: 'Your Account',
    personalInfo: 'Personal Information',
    cardsAccounts: 'Cards & Accounts',
    savedAddresses: 'Saved Addresses',
    notifications: 'Notifications',
    faq: 'FAQ',
    signUp: 'Sign Up',
    manageAccount: 'Manage Account',
    name: 'Name',
    email: 'Email',
    phone: 'Phone Number',
    back: 'Back',
    locating: 'Locating...',
    locationError: 'Could not get location',
    parkingSpot: 'Parking Spot',
    yourLocation: 'Your Location',
    kmAway: 'km away',
    availableSpots: 'Available Spots',
    schedule: 'Schedule',
    duration: 'Duration',
    book: 'Book',
    available: 'available',
    spots: 'spots',
    hours: 'hours',
    hour: 'hour',
    upTo12Hours: 'Up to 12 hours',
    selectDuration: 'Select parking duration',
    closed: 'Closed',
    open24h: 'Open 24h',
    getLocationFirst: 'Get your location first',
    close: 'Close',
    // Booking form
    bookingDetails: 'Booking Details',
    yourName: 'Your Name',
    mobileNumber: 'Mobile Number',
    paymentMethod: 'Payment Method',
    creditCard: 'Credit Card',
    applePay: 'Apple Pay',
    googlePay: 'Google Pay',
    cash: 'Cash',
    confirmBooking: 'Confirm Booking',
    enterName: 'Enter your name',
    enterMobile: 'Enter mobile number',
    plateNumber: 'Plate Number',
    enterPlate: 'Enter plate number',
    enterEmail: 'Enter your email',
    // Booking confirmation
    bookingConfirmed: 'Booking Confirmed!',
    thankYouMessage: 'Thank you for your booking! You will receive an email with your booking details and QR code.',
    bookingId: 'Booking ID',
    towerId: 'Tower ID',
    timeFrame: 'Time Frame',
    scanQrCode: 'Scan this QR code at the parking entrance',
    done: 'Done',
    // Auth screens
    welcome: 'Welcome to',
    selectUserType: 'Select your account type',
    customer: 'Customer',
    admin: 'Admin',
    customerDesc: 'Book parking spots easily',
    adminDesc: 'Manage parking system',
    createAccount: 'Create Account',
    login: 'Login',
    alreadyHaveAccount: 'Already have an account?',
    dontHaveAccount: "Don't have an account?",
    signIn: 'Sign In',
    signUpNow: 'Sign Up',
    username: 'Username',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    enterUsername: 'Enter username',
    enterPassword: 'Enter password',
    loginAsAdmin: 'Admin Login',
    backToSelection: 'Back',
    continueAsGuest: 'Continue as Guest',
    registerSuccess: 'Account created successfully!',
    loginSuccess: 'Login successful!',
    passwordMismatch: 'Passwords do not match',
    fillAllFields: 'Please fill all fields',
  },
  ru: {
    map: 'КАРТА',
    list: 'СПИСОК',
    help: 'ПОМОЩЬ',
    myParking: 'МОЯПАРКОВКА',
    home: 'Главная',
    profile: 'Профиль',
    yourAccount: 'Ваш аккаунт',
    personalInfo: 'Личные данные',
    cardsAccounts: 'Карты и счета',
    savedAddresses: 'Сохранённые адреса',
    notifications: 'Уведомления',
    faq: 'Частые вопросы',
    signUp: 'Регистрация',
    manageAccount: 'Управление аккаунтом',
    name: 'Имя',
    email: 'Эл. почта',
    phone: 'Номер телефона',
    back: 'Назад',
    locating: 'Определение...',
    locationError: 'Не удалось определить',
    parkingSpot: 'Парковочное место',
    yourLocation: 'Ваше местоположение',
    kmAway: 'км',
    availableSpots: 'Свободные места',
    schedule: 'Расписание',
    duration: 'Длительность',
    book: 'Забронировать',
    available: 'свободно',
    spots: 'мест',
    hours: 'часов',
    hour: 'час',
    upTo12Hours: 'До 12 часов',
    selectDuration: 'Выберите длительность парковки',
    closed: 'Закрыто',
    open24h: 'Открыто 24ч',
    getLocationFirst: 'Сначала определите местоположение',
    close: 'Закрыть',
    // Booking form
    bookingDetails: 'Детали бронирования',
    yourName: 'Ваше имя',
    mobileNumber: 'Номер телефона',
    paymentMethod: 'Способ оплаты',
    creditCard: 'Банковская карта',
    applePay: 'Apple Pay',
    googlePay: 'Google Pay',
    cash: 'Наличные',
    confirmBooking: 'Подтвердить бронирование',
    enterName: 'Введите ваше имя',
    enterMobile: 'Введите номер телефона',
    plateNumber: 'Номер автомобиля',
    enterPlate: 'Введите номер автомобиля',
    enterEmail: 'Введите ваш email',
    // Booking confirmation
    bookingConfirmed: 'Бронирование подтверждено!',
    thankYouMessage: 'Спасибо за бронирование! Вы получите email с деталями бронирования и QR-кодом.',
    bookingId: 'ID бронирования',
    towerId: 'ID парковки',
    timeFrame: 'Время',
    scanQrCode: 'Отсканируйте QR-код при въезде на парковку',
    done: 'Готово',
    // Auth screens
    welcome: 'Добро пожаловать в',
    selectUserType: 'Выберите тип аккаунта',
    customer: 'Клиент',
    admin: 'Администратор',
    customerDesc: 'Бронируйте парковки легко',
    adminDesc: 'Управление системой парковки',
    createAccount: 'Создать аккаунт',
    login: 'Войти',
    alreadyHaveAccount: 'Уже есть аккаунт?',
    dontHaveAccount: 'Нет аккаунта?',
    signIn: 'Войти',
    signUpNow: 'Регистрация',
    username: 'Имя пользователя',
    password: 'Пароль',
    confirmPassword: 'Подтвердите пароль',
    enterUsername: 'Введите имя пользователя',
    enterPassword: 'Введите пароль',
    loginAsAdmin: 'Вход администратора',
    backToSelection: 'Назад',
    continueAsGuest: 'Продолжить как гость',
    registerSuccess: 'Аккаунт успешно создан!',
    loginSuccess: 'Вход выполнен успешно!',
    passwordMismatch: 'Пароли не совпадают',
    fillAllFields: 'Заполните все поля',
  },
  ar: {
    map: 'خريطة',
    list: 'قائمة',
    help: 'مساعدة',
    myParking: 'موقفي',
    home: 'الرئيسية',
    profile: 'الملف الشخصي',
    yourAccount: 'حسابك',
    personalInfo: 'المعلومات الشخصية',
    cardsAccounts: 'البطاقات والحسابات',
    savedAddresses: 'العناوين المحفوظة',
    notifications: 'الإشعارات',
    faq: 'الأسئلة الشائعة',
    signUp: 'التسجيل',
    manageAccount: 'إدارة الحساب',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    phone: 'رقم الهاتف',
    back: 'رجوع',
    locating: 'جاري التحديد...',
    locationError: 'تعذر تحديد الموقع',
    parkingSpot: 'موقف سيارات',
    yourLocation: 'موقعك',
    kmAway: 'كم',
    availableSpots: 'الأماكن المتاحة',
    schedule: 'الجدول',
    duration: 'المدة',
    book: 'حجز',
    available: 'متاح',
    spots: 'أماكن',
    hours: 'ساعات',
    hour: 'ساعة',
    upTo12Hours: 'حتى 12 ساعة',
    selectDuration: 'اختر مدة الوقوف',
    closed: 'مغلق',
    open24h: 'مفتوح 24 ساعة',
    getLocationFirst: 'حدد موقعك أولاً',
    close: 'إغلاق',
    // Booking form
    bookingDetails: 'تفاصيل الحجز',
    yourName: 'اسمك',
    mobileNumber: 'رقم الجوال',
    paymentMethod: 'طريقة الدفع',
    creditCard: 'بطاقة ائتمان',
    applePay: 'Apple Pay',
    googlePay: 'Google Pay',
    cash: 'نقدي',
    confirmBooking: 'تأكيد الحجز',
    enterName: 'أدخل اسمك',
    enterMobile: 'أدخل رقم الجوال',
    plateNumber: 'رقم اللوحة',
    enterPlate: 'أدخل رقم اللوحة',
    enterEmail: 'أدخل بريدك الإلكتروني',
    // Booking confirmation
    bookingConfirmed: 'تم تأكيد الحجز!',
    thankYouMessage: 'شكراً لحجزك! ستتلقى بريداً إلكترونياً يحتوي على تفاصيل الحجز ورمز QR.',
    bookingId: 'رقم الحجز',
    towerId: 'رقم الموقف',
    timeFrame: 'المدة الزمنية',
    scanQrCode: 'امسح رمز QR عند مدخل الموقف',
    done: 'تم',
    // Auth screens
    welcome: 'مرحباً بك في',
    selectUserType: 'اختر نوع الحساب',
    customer: 'عميل',
    admin: 'مسؤول',
    customerDesc: 'احجز موقف سيارة بسهولة',
    adminDesc: 'إدارة نظام المواقف',
    createAccount: 'إنشاء حساب',
    login: 'تسجيل الدخول',
    alreadyHaveAccount: 'لديك حساب بالفعل؟',
    dontHaveAccount: 'ليس لديك حساب؟',
    signIn: 'تسجيل الدخول',
    signUpNow: 'سجل الآن',
    username: 'اسم المستخدم',
    password: 'كلمة المرور',
    confirmPassword: 'تأكيد كلمة المرور',
    enterUsername: 'أدخل اسم المستخدم',
    enterPassword: 'أدخل كلمة المرور',
    loginAsAdmin: 'دخول المسؤول',
    backToSelection: 'رجوع',
    continueAsGuest: 'المتابعة كزائر',
    registerSuccess: 'تم إنشاء الحساب بنجاح!',
    loginSuccess: 'تم تسجيل الدخول بنجاح!',
    passwordMismatch: 'كلمات المرور غير متطابقة',
    fillAllFields: 'يرجى ملء جميع الحقول',
  },
}

const languages = [
  { code: 'en', label: 'EN' },
  { code: 'ru', label: 'RU' },
  { code: 'ar', label: 'ع' },
]

// Component to handle map center updates
function MapController({ center, shouldFly }) {
  const map = useMap()

  useEffect(() => {
    if (shouldFly && center) {
      map.flyTo(center, 16, { duration: 1.5 })
    }
  }, [center, shouldFly, map])

  return null
}

function App() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userType, setUserType] = useState(null) // 'customer' or 'admin'
  const [authScreen, setAuthScreen] = useState('selection') // 'selection', 'customerRegister', 'customerLogin', 'adminLogin'
  const [currentUser, setCurrentUser] = useState(null)

  // Registration/Login form state
  const [regName, setRegName] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regConfirmPassword, setRegConfirmPassword] = useState('')
  const [loginUsername, setLoginUsername] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [authError, setAuthError] = useState('')

  // Admin state
  const [adminTab, setAdminTab] = useState('overview') // 'overview' or 'bookings'
  const [bookingTimeFilter, setBookingTimeFilter] = useState('all') // 'all', '24h', '7d', '30d'
  const [bookingSearchName, setBookingSearchName] = useState('')
  const [bookingSearchPlate, setBookingSearchPlate] = useState('')
  const [bookingSearchTime, setBookingSearchTime] = useState('')
  const [bookingSortBy, setBookingSortBy] = useState('recent') // 'recent', 'oldest', 'name-asc', 'name-desc', 'price-high', 'price-low'
  const [slotSearchNumber, setSlotSearchNumber] = useState('') // Search for slot numbers
  const [blockedSlots, setBlockedSlots] = useState(() => {
    const saved = localStorage.getItem('blockedSlots')
    return saved ? JSON.parse(saved) : [3, 17, 58, 71, 85, 93, 99]
  })
  const [cancelledBookingSlots, setCancelledBookingSlots] = useState(() => {
    const saved = localStorage.getItem('cancelledBookingSlots')
    return saved ? JSON.parse(saved) : []
  })
  const [liveBookings, setLiveBookings] = useState(() => {
    const saved = localStorage.getItem('liveBookings')
    return saved ? JSON.parse(saved) : []
  })
  const [selectedSlotForAction, setSelectedSlotForAction] = useState(null) // Slot selected for blocking/unblocking
  const [showSlotConfirmation, setShowSlotConfirmation] = useState(false) // Confirmation for booked slots
  const [slotActionType, setSlotActionType] = useState(null) // 'block', 'unblock', or 'free' for confirmation

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('blockedSlots', JSON.stringify(blockedSlots))
  }, [blockedSlots])

  useEffect(() => {
    localStorage.setItem('cancelledBookingSlots', JSON.stringify(cancelledBookingSlots))
  }, [cancelledBookingSlots])

  useEffect(() => {
    localStorage.setItem('liveBookings', JSON.stringify(liveBookings))
  }, [liveBookings])

  // Main app state
  const [currentPage, setCurrentPage] = useState('home')
  const [activeView, setActiveView] = useState('map')
  const [currentLang, setCurrentLang] = useState('en')
  const [showLangMenu, setShowLangMenu] = useState(false)
  const [showSideMenu, setShowSideMenu] = useState(false)
  const [selectedSpot, setSelectedSpot] = useState(null)
  const [selectedDuration, setSelectedDuration] = useState(1)
  const [showBookingForm, setShowBookingForm] = useState(false)
  const [bookingName, setBookingName] = useState('')
  const [bookingMobile, setBookingMobile] = useState('')
  const [bookingEmail, setBookingEmail] = useState('')
  const [bookingPayment, setBookingPayment] = useState('creditCard')
  const [bookingPlate, setBookingPlate] = useState('')
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [bookingInfo, setBookingInfo] = useState(null)

  // Map & GPS states
  const [mapCenter, setMapCenter] = useState([25.2048, 55.2708]) // Dubai default
  const [userLocation, setUserLocation] = useState(null)
  const [isLocating, setIsLocating] = useState(false)
  const [locationError, setLocationError] = useState(null)
  const [shouldFlyToLocation, setShouldFlyToLocation] = useState(false)

  const t = translations[currentLang]
  const isRTL = currentLang === 'ar'

  // Auth handlers
  const handleCustomerRegister = () => {
    setAuthError('')
    if (!regName || !regPhone || !regEmail || !regPassword || !regConfirmPassword) {
      setAuthError(t.fillAllFields)
      return
    }
    if (regPassword !== regConfirmPassword) {
      setAuthError(t.passwordMismatch)
      return
    }
    // In production, this would call a backend API
    const user = {
      name: regName,
      phone: regPhone,
      email: regEmail,
      type: 'customer'
    }
    setCurrentUser(user)
    setUserType('customer')
    setIsAuthenticated(true)
    // Pre-fill booking form with user info
    setBookingName(regName)
    setBookingMobile(regPhone)
    setBookingEmail(regEmail)
    // Clear form
    setRegName('')
    setRegPhone('')
    setRegEmail('')
    setRegPassword('')
    setRegConfirmPassword('')
  }

  const handleCustomerLogin = () => {
    setAuthError('')
    if (!loginUsername || !loginPassword) {
      setAuthError(t.fillAllFields)
      return
    }
    // In production, verify credentials with backend
    const user = {
      name: loginUsername,
      type: 'customer'
    }
    setCurrentUser(user)
    setUserType('customer')
    setIsAuthenticated(true)
    setLoginUsername('')
    setLoginPassword('')
  }

  const handleAdminLogin = () => {
    setAuthError('')
    if (!loginUsername || !loginPassword) {
      setAuthError(t.fillAllFields)
      return
    }
    // Admin credentials for Dubai Mall Parking
    if (loginUsername === 'JAN' && loginPassword === 'abc') {
      const user = {
        name: 'Dubai Mall Parking',
        type: 'admin'
      }
      setCurrentUser(user)
      setUserType('admin')
      setIsAuthenticated(true)
      setLoginUsername('')
      setLoginPassword('')
    } else {
      setAuthError('Invalid credentials')
    }
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
    setUserType(null)
    setCurrentUser(null)
    setAuthScreen('selection')
    setCurrentPage('home')
  }

  const goBackToSelection = () => {
    setAuthScreen('selection')
    setAuthError('')
    setRegName('')
    setRegPhone('')
    setRegEmail('')
    setRegPassword('')
    setRegConfirmPassword('')
    setLoginUsername('')
    setLoginPassword('')
  }

  // Sample parking spots (Dubai area) with additional data
  const parkingSpots = [
    { id: 1, lat: 25.2048, lng: 55.2708, name: 'Dubai Mall Parking', totalSpots: 120, availableSpots: 45, schedule: '06:00 - 00:00', is24h: false },
    { id: 2, lat: 25.1972, lng: 55.2744, name: 'Business Bay Parking', totalSpots: 80, availableSpots: 12, schedule: '24h', is24h: true },
    { id: 3, lat: 25.2285, lng: 55.2867, name: 'DIFC Parking', totalSpots: 200, availableSpots: 78, schedule: '07:00 - 23:00', is24h: false },
    { id: 4, lat: 25.0657, lng: 55.1713, name: 'Palm Jumeirah Parking', totalSpots: 150, availableSpots: 5, schedule: '24h', is24h: true },
    { id: 5, lat: 25.0762, lng: 55.1401, name: 'Marina Walk Parking', totalSpots: 100, availableSpots: 33, schedule: '08:00 - 02:00', is24h: false },
    { id: 6, lat: 25.2532, lng: 55.3326, name: 'Festival City Parking', totalSpots: 300, availableSpots: 156, schedule: '24h', is24h: true },
    { id: 7, lat: 25.1185, lng: 55.2006, name: 'Mall of Emirates Parking', totalSpots: 250, availableSpots: 89, schedule: '10:00 - 00:00', is24h: false },
    { id: 8, lat: 25.2614, lng: 55.2965, name: 'Deira City Centre Parking', totalSpots: 180, availableSpots: 24, schedule: '09:00 - 23:00', is24h: false },
  ]

  // Time slots for booking
  // Duration options (1-12 hours)
  const durationOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

  // Calculate distances and sort parking spots
  const sortedParkingSpots = useMemo(() => {
    if (!userLocation) return parkingSpots.map(spot => ({ ...spot, distance: null }))

    return parkingSpots
      .map(spot => ({
        ...spot,
        distance: calculateDistance(userLocation[0], userLocation[1], spot.lat, spot.lng)
      }))
      .sort((a, b) => a.distance - b.distance)
  }, [userLocation, parkingSpots])

  // Get user's current location
  const getUserLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(t.locationError)
      return
    }

    setIsLocating(true)
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setUserLocation([latitude, longitude])
        setMapCenter([latitude, longitude])
        setShouldFlyToLocation(true)
        setIsLocating(false)

        // Reset fly trigger after animation
        setTimeout(() => setShouldFlyToLocation(false), 2000)
      },
      (error) => {
        setIsLocating(false)
        setLocationError(t.locationError)
        console.error('Geolocation error:', error)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    )
  }

  const handleLangChange = (langCode) => {
    setCurrentLang(langCode)
    setShowLangMenu(false)
  }

  const navigateTo = (page) => {
    setCurrentPage(page)
    setShowSideMenu(false)
  }

  const openSpotDetails = (spot) => {
    setSelectedSpot(spot)
  }

  const closeSpotDetails = () => {
    setSelectedSpot(null)
  }

  const menuItems = [
    {
      key: 'home',
      label: t.home,
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M3 12L5 10M5 10L12 3L19 10M5 10V20C5 20.5523 5.44772 21 6 21H9M19 10L21 12M19 10V20C19 20.5523 18.5523 21 18 21H15M9 21C9.55228 21 10 20.5523 10 20V16C10 15.4477 10.4477 15 11 15H13C13.5523 15 14 15.4477 14 16V20C14 20.5523 14.4477 21 15 21M9 21H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    },
    {
      key: 'help',
      label: t.help,
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
          <path d="M9.09 9C9.3251 8.33167 9.78915 7.76811 10.4 7.40913C11.0108 7.05016 11.7289 6.91894 12.4272 7.03871C13.1255 7.15849 13.7588 7.52152 14.2151 8.06353C14.6713 8.60553 14.9211 9.29152 14.92 10C14.92 12 11.92 13 11.92 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="17" r="1" fill="currentColor" />
        </svg>
      )
    },
    {
      key: 'profile',
      label: t.profile,
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
          <path d="M4 21C4 17.134 7.58172 14 12 14C16.4183 14 20 17.134 20 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    },
  ]

  const profileItems = [
    { key: 'personalInfo', label: t.personalInfo, page: 'personalInfo', icon: <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" /><path d="M4 21C4 17.134 7.58172 14 12 14C16.4183 14 20 17.134 20 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> },
    { key: 'cardsAccounts', label: t.cardsAccounts, page: 'cardsAccounts', icon: <svg viewBox="0 0 24 24" fill="none"><rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2" /><path d="M2 10H22" stroke="currentColor" strokeWidth="2" /><path d="M6 15H10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> },
    { key: 'savedAddresses', label: t.savedAddresses, page: 'savedAddresses', icon: <svg viewBox="0 0 24 24" fill="none"><path d="M12 21C12 21 19 15.5 19 10C19 6.13401 15.866 3 12 3C8.13401 3 5 6.13401 5 10C5 15.5 12 21 12 21Z" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="2" /></svg> },
    { key: 'notifications', label: t.notifications, page: 'notifications', icon: <svg viewBox="0 0 24 24" fill="none"><path d="M18 8C18 6.4087 17.3679 4.88258 16.2426 3.75736C15.1174 2.63214 13.5913 2 12 2C10.4087 2 8.88258 2.63214 7.75736 3.75736C6.63214 4.88258 6 6.4087 6 8C6 15 3 17 3 17H21C21 17 18 15 18 8Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M13.73 21C13.5542 21.3031 13.3019 21.5547 12.9982 21.7295C12.6946 21.9044 12.3504 21.9965 12 21.9965C11.6496 21.9965 11.3054 21.9044 11.0018 21.7295C10.6982 21.5547 10.4458 21.3031 10.27 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> },
  ]

  const helpItems = [
    { key: 'faq', label: t.faq, icon: <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" /><path d="M9.09 9C9.3251 8.33167 9.78915 7.76811 10.4 7.40913C11.0108 7.05016 11.7289 6.91894 12.4272 7.03871C13.1255 7.15849 13.7588 7.52152 14.2151 8.06353C14.6713 8.60553 14.9211 9.29152 14.92 10C14.92 12 11.92 13 11.92 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="17" r="1" fill="currentColor" /></svg> },
    { key: 'signUp', label: t.signUp, icon: <svg viewBox="0 0 24 24" fill="none"><path d="M16 21V19C16 17.9391 15.5786 16.9217 14.8284 16.1716C14.0783 15.4214 13.0609 15 12 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="8.5" cy="7" r="4" stroke="currentColor" strokeWidth="2" /><path d="M20 8V14M17 11H23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> },
    { key: 'manageAccount', label: t.manageAccount, icon: <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" /><path d="M19.4 15C19.2669 15.3016 19.2272 15.6362 19.286 15.9606C19.3448 16.285 19.4995 16.5843 19.73 16.82L19.79 16.88C19.976 17.0657 20.1235 17.2863 20.2241 17.5291C20.3248 17.7719 20.3766 18.0322 20.3766 18.295C20.3766 18.5578 20.3248 18.8181 20.2241 19.0609C20.1235 19.3037 19.976 19.5243 19.79 19.71C19.6043 19.896 19.3837 20.0435 19.1409 20.1441C18.8981 20.2448 18.6378 20.2966 18.375 20.2966C18.1122 20.2966 17.8519 20.2448 17.6091 20.1441C17.3663 20.0435 17.1457 19.896 16.96 19.71L16.9 19.65C16.6643 19.4195 16.365 19.2648 16.0406 19.206C15.7162 19.1472 15.3816 19.1869 15.08 19.32C14.7842 19.4468 14.532 19.6572 14.3543 19.9255C14.1766 20.1938 14.0813 20.5082 14.08 20.83V21C14.08 21.5304 13.8693 22.0391 13.4942 22.4142C13.1191 22.7893 12.6104 23 12.08 23C11.5496 23 11.0409 22.7893 10.6658 22.4142C10.2907 22.0391 10.08 21.5304 10.08 21V20.91C10.0723 20.579 9.96512 20.258 9.77251 19.9887C9.5799 19.7194 9.31074 19.5143 9 19.4C8.69838 19.2669 8.36381 19.2272 8.03941 19.286C7.71502 19.3448 7.41568 19.4995 7.18 19.73L7.12 19.79C6.93425 19.976 6.71368 20.1235 6.47088 20.2241C6.22808 20.3248 5.96783 20.3766 5.705 20.3766C5.44217 20.3766 5.18192 20.3248 4.93912 20.2241C4.69632 20.1235 4.47575 19.976 4.29 19.79C4.10405 19.6043 3.95653 19.3837 3.85588 19.1409C3.75523 18.8981 3.70343 18.6378 3.70343 18.375C3.70343 18.1122 3.75523 17.8519 3.85588 17.6091C3.95653 17.3663 4.10405 17.1457 4.29 16.96L4.35 16.9C4.58054 16.6643 4.73519 16.365 4.794 16.0406C4.85282 15.7162 4.81312 15.3816 4.68 15.08C4.55324 14.7842 4.34276 14.532 4.07447 14.3543C3.80618 14.1766 3.49179 14.0813 3.17 14.08H3C2.46957 14.08 1.96086 13.8693 1.58579 13.4942C1.21071 13.1191 1 12.6104 1 12.08C1 11.5496 1.21071 11.0409 1.58579 10.6658C1.96086 10.2907 2.46957 10.08 3 10.08H3.09C3.42099 10.0723 3.742 9.96512 4.0113 9.77251C4.28059 9.5799 4.48572 9.31074 4.6 9C4.73312 8.69838 4.77282 8.36381 4.714 8.03941C4.65519 7.71502 4.50054 7.41568 4.27 7.18L4.21 7.12C4.02405 6.93425 3.87653 6.71368 3.77588 6.47088C3.67523 6.22808 3.62343 5.96783 3.62343 5.705C3.62343 5.44217 3.67523 5.18192 3.77588 4.93912C3.87653 4.69632 4.02405 4.47575 4.21 4.29C4.39575 4.10405 4.61632 3.95653 4.85912 3.85588C5.10192 3.75523 5.36217 3.70343 5.625 3.70343C5.88783 3.70343 6.14808 3.75523 6.39088 3.85588C6.63368 3.95653 6.85425 4.10405 7.04 4.29L7.1 4.35C7.33568 4.58054 7.63502 4.73519 7.95941 4.794C8.28381 4.85282 8.61838 4.81312 8.92 4.68H9C9.29577 4.55324 9.54802 4.34276 9.72569 4.07447C9.90337 3.80618 9.99872 3.49179 10 3.17V3C10 2.46957 10.2107 1.96086 10.5858 1.58579C10.9609 1.21071 11.4696 1 12 1C12.5304 1 13.0391 1.21071 13.4142 1.58579C13.7893 1.96086 14 2.46957 14 3V3.09C14.0013 3.41179 14.0966 3.72618 14.2743 3.99447C14.452 4.26276 14.7042 4.47324 15 4.6C15.3016 4.73312 15.6362 4.77282 15.9606 4.714C16.285 4.65519 16.5843 4.50054 16.82 4.27L16.88 4.21C17.0657 4.02405 17.2863 3.87653 17.5291 3.77588C17.7719 3.67523 18.0322 3.62343 18.295 3.62343C18.5578 3.62343 18.8181 3.67523 19.0609 3.77588C19.3037 3.87653 19.5243 4.02405 19.71 4.21C19.896 4.39575 20.0435 4.61632 20.1441 4.85912C20.2448 5.10192 20.2966 5.36217 20.2966 5.625C20.2966 5.88783 20.2448 6.14808 20.1441 6.39088C20.0435 6.63368 19.896 6.85425 19.71 7.04L19.65 7.1C19.4195 7.33568 19.2648 7.63502 19.206 7.95941C19.1472 8.28381 19.1869 8.61838 19.32 8.92V9C19.4468 9.29577 19.6572 9.54802 19.9255 9.72569C20.1938 9.90337 20.5082 9.99872 20.83 10H21C21.5304 10 22.0391 10.2107 22.4142 10.5858C22.7893 10.9609 23 11.4696 23 12C23 12.5304 22.7893 13.0391 22.4142 13.4142C22.0391 13.7893 21.5304 14 21 14H20.91C20.5882 14.0013 20.2738 14.0966 20.0055 14.2743C19.7372 14.452 19.5268 14.7042 19.4 15Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> },
  ]

  const personalInfoFields = [
    { key: 'name', label: t.name, icon: <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" /><path d="M4 21C4 17.134 7.58172 14 12 14C16.4183 14 20 17.134 20 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> },
    { key: 'phone', label: t.phone, icon: <svg viewBox="0 0 24 24" fill="none"><path d="M22 16.92V19.92C22.0011 20.1985 21.9441 20.4742 21.8325 20.7293C21.7209 20.9845 21.5573 21.2136 21.3521 21.4019C21.1468 21.5901 20.9046 21.7335 20.6407 21.8227C20.3769 21.9119 20.0974 21.9451 19.82 21.92C16.7428 21.5856 13.787 20.5341 11.19 18.85C8.77382 17.3147 6.72533 15.2662 5.18999 12.85C3.49997 10.2412 2.44824 7.27099 2.11999 4.18C2.095 3.90347 2.12787 3.62476 2.21649 3.36162C2.30512 3.09849 2.44756 2.85669 2.63476 2.65162C2.82196 2.44655 3.0498 2.28271 3.30379 2.17052C3.55777 2.05833 3.83233 2.00026 4.10999 2H7.10999C7.5953 1.99522 8.06579 2.16708 8.43376 2.48353C8.80173 2.79999 9.04207 3.23945 9.10999 3.72C9.23662 4.68007 9.47144 5.62273 9.80999 6.53C9.94454 6.88792 9.97366 7.27691 9.8939 7.65088C9.81415 8.02485 9.62886 8.36811 9.35999 8.64L8.08999 9.91C9.51355 12.4135 11.5864 14.4864 14.09 15.91L15.36 14.64C15.6319 14.3711 15.9751 14.1858 16.3491 14.1061C16.7231 14.0263 17.1121 14.0555 17.47 14.19C18.3773 14.5286 19.3199 14.7634 20.28 14.89C20.7658 14.9585 21.2094 15.2032 21.5265 15.5775C21.8437 15.9518 22.0122 16.4296 22 16.92Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> },
    { key: 'email', label: t.email, icon: <svg viewBox="0 0 24 24" fill="none"><path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M22 6L12 13L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> },
  ]

  // Render the list view
  const renderListView = () => (
    <div className="list-view">
      {!userLocation && (
        <div className="list-notice">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
            <path d="M12 8V12M12 16H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>{t.getLocationFirst}</span>
          <button className="get-location-btn" onClick={getUserLocation}>
            {isLocating ? t.locating : t.yourLocation}
          </button>
        </div>
      )}

      <div className="parking-list">
        {sortedParkingSpots.map((spot, index) => (
          <button
            key={spot.id}
            className="parking-list-item"
            onClick={() => openSpotDetails(spot)}
          >
            <div className="parking-list-rank">{index + 1}</div>
            <div className="parking-list-info">
              <h3 className="parking-list-name">{spot.name}</h3>
              <div className="parking-list-meta">
                <span className={`spots-badge ${spot.availableSpots < 10 ? 'low' : ''}`}>
                  {spot.availableSpots} {t.available}
                </span>
                {spot.distance !== null && (
                  <span className="distance-badge">
                    {spot.distance.toFixed(1)} {t.kmAway}
                  </span>
                )}
              </div>
            </div>
            <svg className="parking-list-arrow" viewBox="0 0 24 24" fill="none">
              <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  )

  // Render spot detail modal
  const renderSpotModal = () => {
    // Don't show spot modal if booking form or confirmation is showing
    if (!selectedSpot || showBookingForm || showConfirmation) return null

    return (
      <>
        <div className="modal-overlay" onClick={closeSpotDetails} />
        <div className="spot-modal">
          <div className="spot-modal-header">
            <h2>{selectedSpot.name}</h2>
            <button className="modal-close-btn" onClick={closeSpotDetails}>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <div className="spot-modal-content">
            {/* Distance */}
            {selectedSpot.distance != null && (
              <div className="spot-distance">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M12 21C12 21 19 15.5 19 10C19 6.13401 15.866 3 12 3C8.13401 3 5 6.13401 5 10C5 15.5 12 21 12 21Z" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span>{selectedSpot.distance.toFixed(1)} {t.kmAway}</span>
              </div>
            )}

            {/* Available Spots */}
            <div className="spot-section">
              <h3>{t.availableSpots}</h3>
              <div className="spot-availability">
                <div className="availability-circle">
                  <span className="availability-number">{selectedSpot.availableSpots}</span>
                  <span className="availability-total">/ {selectedSpot.totalSpots}</span>
                </div>
                <span className="availability-label">{t.spots} {t.available}</span>
              </div>
            </div>

            {/* Schedule */}
            <div className="spot-section">
              <h3>{t.schedule}</h3>
              <div className="spot-schedule">
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                  <path d="M12 6V12L16 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <span>{selectedSpot.is24h ? t.open24h : selectedSpot.schedule}</span>
              </div>
            </div>

            {/* Duration Selector */}
            <div className="spot-section">
              <h3>{t.duration} ({t.upTo12Hours})</h3>
              <p className="duration-hint">{t.selectDuration}</p>
              <div className="duration-selector">
                <button
                  className="duration-btn minus"
                  onClick={() => setSelectedDuration(d => Math.max(1, d - 1))}
                  disabled={selectedDuration <= 1}
                >
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
                <div className="duration-display">
                  <span className="duration-value">{selectedDuration}</span>
                  <span className="duration-unit">{selectedDuration === 1 ? t.hour : t.hours}</span>
                </div>
                <button
                  className="duration-btn plus"
                  onClick={() => setSelectedDuration(d => Math.min(12, d + 1))}
                  disabled={selectedDuration >= 12}
                >
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <div className="duration-quick-select">
                {[1, 2, 4, 8, 12].map(hours => (
                  <button
                    key={hours}
                    className={`quick-duration ${selectedDuration === hours ? 'active' : ''}`}
                    onClick={() => setSelectedDuration(hours)}
                  >
                    {hours}h
                  </button>
                ))}
              </div>
            </div>

            {/* Book Button */}
            <button className="book-btn" onClick={() => setShowBookingForm(true)}>
              {t.book} {selectedDuration} {selectedDuration === 1 ? t.hour : t.hours}
            </button>
          </div>
        </div>
      </>
    )
  }

  // Booking handlers - defined at component level so they're accessible by all render functions
  const handleConfirmBooking = async () => {
    if (!selectedSpot) return

    const now = new Date()
    const endDate = new Date(now.getTime() + selectedDuration * 60 * 60 * 1000)
    
    // Generate booking info
    const bookingData = {
      bookingId: 'BK' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 4).toUpperCase(),
      towerId: selectedSpot.id,
      towerName: selectedSpot.name,
      duration: selectedDuration,
      startTime: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      endTime: endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      name: bookingName,
      mobile: bookingMobile,
      email: bookingEmail,
      plate: bookingPlate,
      payment: bookingPayment
    }
    
    // Create live booking entry for admin dashboard
    const liveBookingEntry = {
      id: bookingData.bookingId,
      slotNumber: Math.floor(Math.random() * 100) + 1, // Assign random slot for demo
      name: bookingName,
      email: bookingEmail,
      plate: bookingPlate,
      mobile: bookingMobile,
      startTime: bookingData.startTime,
      endTime: bookingData.endTime,
      duration: selectedDuration,
      date: now.toISOString().split('T')[0],
      timestamp: now.toISOString(),
      price: selectedDuration * 15, // AED 15 per hour
      location: selectedSpot.name,
      paymentMethod: bookingPayment
    }
    
    // Add to live bookings
    setLiveBookings(prev => [liveBookingEntry, ...prev])
    
    setBookingInfo(bookingData)
    setShowBookingForm(false)
    setShowConfirmation(true)

    // Generate QR code URL for email
    const qrData = encodeURIComponent(JSON.stringify({
      bookingId: bookingData.bookingId,
      towerId: bookingData.towerId,
      timeFrame: `${bookingData.startTime} - ${bookingData.endTime}`
    }))
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrData}`

    // Send confirmation email using EmailJS
    const emailParams = {
      to_email: bookingEmail,
      to_name: bookingName,
      booking_id: bookingData.bookingId,
      tower_id: bookingData.towerId,
      tower_name: bookingData.towerName,
      start_time: bookingData.startTime,
      end_time: bookingData.endTime,
      duration: `${bookingData.duration} hour${bookingData.duration > 1 ? 's' : ''}`,
      plate_number: bookingPlate,
      mobile: bookingMobile,
      payment_method: bookingPayment,
      qr_code_url: qrCodeUrl
    }

    try {
      // Only send if EmailJS is configured (not placeholder values)
      if (EMAILJS_SERVICE_ID !== 'YOUR_SERVICE_ID') {
        await emailjs.send(
          EMAILJS_SERVICE_ID,
          EMAILJS_TEMPLATE_ID,
          emailParams,
          EMAILJS_PUBLIC_KEY
        )
        console.log('Email sent successfully to:', bookingEmail)
      } else {
        console.log('EmailJS not configured. Email would be sent to:', bookingEmail)
        console.log('Email params:', emailParams)
      }
    } catch (error) {
      console.error('Failed to send email:', error)
    }
  }

  const handleCloseConfirmation = () => {
    setShowConfirmation(false)
    setSelectedSpot(null)
    setBookingName('')
    setBookingMobile('')
    setBookingEmail('')
    setBookingPlate('')
    setBookingPayment('creditCard')
    setSelectedDuration(1)
    setBookingInfo(null)
  }

  // Booking Form Modal
  const renderBookingForm = () => {
    if (!showBookingForm || !selectedSpot) return null

    const paymentMethods = [
      { id: 'creditCard', label: t.creditCard, icon: '💳' },
      { id: 'applePay', label: t.applePay, icon: '' },
      { id: 'googlePay', label: t.googlePay, icon: '🔵' },
      { id: 'cash', label: t.cash, icon: '💵' },
    ]

    return (
      <>
        <div className="modal-overlay" onClick={() => setShowBookingForm(false)} />
        <div className="booking-modal">
          <div className="booking-modal-header">
            <h2>{t.bookingDetails}</h2>
            <button className="modal-close-btn" onClick={() => setShowBookingForm(false)}>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <div className="booking-modal-content">
            {/* Booking Summary */}
            <div className="booking-summary">
              <div className="booking-summary-item">
                <span className="summary-label">{t.parkingSpot}</span>
                <span className="summary-value">{selectedSpot.name}</span>
              </div>
              <div className="booking-summary-item">
                <span className="summary-label">{t.duration}</span>
                <span className="summary-value">{selectedDuration} {selectedDuration === 1 ? t.hour : t.hours}</span>
              </div>
            </div>

            {/* Name Input */}
            <div className="booking-field">
              <label>{t.yourName}</label>
              <input
                type="text"
                placeholder={t.enterName}
                value={bookingName}
                onChange={(e) => setBookingName(e.target.value)}
              />
            </div>

            {/* Mobile Input */}
            <div className="booking-field">
              <label>{t.mobileNumber}</label>
              <input
                type="tel"
                placeholder={t.enterMobile}
                value={bookingMobile}
                onChange={(e) => setBookingMobile(e.target.value)}
              />
            </div>

            {/* Email Input */}
            <div className="booking-field">
              <label>{t.email}</label>
              <input
                type="email"
                placeholder={t.enterEmail}
                value={bookingEmail}
                onChange={(e) => setBookingEmail(e.target.value)}
              />
            </div>

            {/* Plate Number Input */}
            <div className="booking-field">
              <label>{t.plateNumber}</label>
              <input
                type="text"
                placeholder={t.enterPlate}
                value={bookingPlate}
                onChange={(e) => setBookingPlate(e.target.value.toUpperCase())}
              />
            </div>

            {/* Payment Method */}
            <div className="booking-field">
              <label>{t.paymentMethod}</label>
              <div className="payment-methods">
                {paymentMethods.map(method => (
                  <button
                    key={method.id}
                    className={`payment-method ${bookingPayment === method.id ? 'active' : ''}`}
                    onClick={() => setBookingPayment(method.id)}
                  >
                    <span className="payment-icon">{method.icon}</span>
                    <span className="payment-label">{method.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Confirm Button */}
            <button
              className="confirm-booking-btn"
              onClick={handleConfirmBooking}
              disabled={!bookingName || !bookingMobile || !bookingEmail || !bookingPlate}
            >
              {t.confirmBooking}
            </button>
          </div>
        </div>
      </>
    )
  }

  const renderBookingConfirmation = () => {
    if (!showConfirmation || !bookingInfo) return null

    // Generate QR code data
    const qrData = encodeURIComponent(JSON.stringify({
      bookingId: bookingInfo.bookingId,
      towerId: bookingInfo.towerId,
      timeFrame: `${bookingInfo.startTime} - ${bookingInfo.endTime}`
    }))

    // Using QR code API to generate QR code
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrData}`

    return (
      <>
        <div className="modal-overlay" onClick={handleCloseConfirmation} />
        <div className="confirmation-modal">
          <div className="confirmation-header">
            <div className="confirmation-check">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2>{t.bookingConfirmed}</h2>
            <p className="thank-you-message">{t.thankYouMessage}</p>
          </div>

          <div className="confirmation-content">
            <div className="qr-code-container">
              <img src={qrCodeUrl} alt="Booking QR Code" className="qr-code" />
            </div>

            <div className="confirmation-details">
              <div className="confirmation-detail-item">
                <span className="detail-label">{t.bookingId}</span>
                <span className="detail-value">{bookingInfo.bookingId}</span>
              </div>
              <div className="confirmation-detail-item">
                <span className="detail-label">{t.towerId}</span>
                <span className="detail-value">{bookingInfo.towerId} - {bookingInfo.towerName}</span>
              </div>
              <div className="confirmation-detail-item">
                <span className="detail-label">{t.timeFrame}</span>
                <span className="detail-value">{bookingInfo.startTime} - {bookingInfo.endTime} ({bookingInfo.duration} {bookingInfo.duration === 1 ? t.hour : t.hours})</span>
              </div>
              <div className="confirmation-detail-item">
                <span className="detail-label">{t.email}</span>
                <span className="detail-value">{bookingInfo.email}</span>
              </div>
            </div>

            <p className="qr-instruction">{t.scanQrCode}</p>

            <button className="done-btn" onClick={handleCloseConfirmation}>
              {t.done}
            </button>
          </div>
        </div>
      </>
    )
  }

  const renderHomePage = () => (
    <main className="map-container">
      {activeView === 'map' ? (
        <MapContainer
          center={mapCenter}
          zoom={13}
          className="leaflet-map"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController center={userLocation} shouldFly={shouldFlyToLocation} />

          {sortedParkingSpots.map((spot) => (
            <Marker
              key={spot.id}
              position={[spot.lat, spot.lng]}
              icon={parkingIcon}
              eventHandlers={{
                click: () => {
                  openSpotDetails(spot)
                }
              }}
            >
              <Popup>
                <div style={{ textAlign: 'center' }}>
                  <strong>{spot.name}</strong><br />
                  <small>{spot.availableSpots} {t.spots} {t.available}</small><br />
                  <button
                    style={{
                      marginTop: '8px',
                      padding: '8px 16px',
                      background: '#00d4aa',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                    onClick={() => openSpotDetails(spot)}
                  >
                    Book Now
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}

          {userLocation && (
            <Marker position={userLocation} icon={userIcon}>
              <Popup>{t.yourLocation}</Popup>
            </Marker>
          )}
        </MapContainer>
      ) : (
        renderListView()
      )}

      {/* View Toggle */}
      <div className="view-toggle">
        <button
          className={`toggle-btn ${activeView === 'map' ? 'active' : ''}`}
          onClick={() => setActiveView('map')}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M9 20L3 17V4L9 7M9 20L15 17M9 20V7M15 17L21 20V7L15 4M15 17V4M9 7L15 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t.map}
        </button>
        <button
          className={`toggle-btn ${activeView === 'list' ? 'active' : ''}`}
          onClick={() => setActiveView('list')}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M8 6H21M8 12H21M8 18H21M3 6H3.01M3 12H3.01M3 18H3.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t.list}
        </button>
      </div>

      {/* Bottom Controls */}
      <div className="bottom-controls">
        <button className="help-btn" onClick={() => navigateTo('help')}>{t.help}</button>

        <button
          className={`location-btn ${isLocating ? 'locating' : ''}`}
          onClick={getUserLocation}
          disabled={isLocating}
        >
          {isLocating ? (
            <div className="location-spinner"></div>
          ) : (
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
              <path d="M12 2V4M12 20V22M2 12H4M20 12H22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
            </svg>
          )}
        </button>
      </div>

      {locationError && (
        <div className="location-error">
          {locationError}
        </div>
      )}

      {/* Spot Detail Modal */}
      {renderSpotModal()}
      {renderBookingForm()}
      {renderBookingConfirmation()}
    </main>
  )

  const renderProfilePage = () => (
    <main className="page-container">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigateTo('home')}>
          <svg viewBox="0 0 24 24" fill="none"><path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {t.back}
        </button>
        <h1 className="page-title">{t.profile}</h1>
      </div>
      <div className="page-section">
        <h2 className="section-title">{t.yourAccount}</h2>
        <div className="menu-list">
          {profileItems.map((item) => (
            <button key={item.key} className="menu-list-item" onClick={() => item.page && navigateTo(item.page)}>
              <div className="menu-list-icon">{item.icon}</div>
              <span className="menu-list-label">{item.label}</span>
              <svg className="menu-list-arrow" viewBox="0 0 24 24" fill="none"><path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </div>
      </div>
    </main>
  )

  const renderPersonalInfoPage = () => (
    <main className="page-container">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigateTo('profile')}>
          <svg viewBox="0 0 24 24" fill="none"><path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {t.back}
        </button>
        <h1 className="page-title">{t.personalInfo}</h1>
      </div>
      <div className="page-section">
        <div className="menu-list">
          {personalInfoFields.map((item) => (
            <button key={item.key} className="menu-list-item">
              <div className="menu-list-icon">{item.icon}</div>
              <span className="menu-list-label">{item.label}</span>
              <svg className="menu-list-arrow" viewBox="0 0 24 24" fill="none"><path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </div>
      </div>
    </main>
  )

  const renderHelpPage = () => (
    <main className="page-container">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigateTo('home')}>
          <svg viewBox="0 0 24 24" fill="none"><path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {t.back}
        </button>
        <h1 className="page-title">{t.help}</h1>
      </div>
      <div className="page-section">
        <div className="menu-list">
          {helpItems.map((item) => (
            <button key={item.key} className="menu-list-item">
              <div className="menu-list-icon">{item.icon}</div>
              <span className="menu-list-label">{item.label}</span>
              <svg className="menu-list-arrow" viewBox="0 0 24 24" fill="none"><path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </div>
      </div>
    </main>
  )

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'profile': return renderProfilePage()
      case 'personalInfo': return renderPersonalInfoPage()
      case 'help': return renderHelpPage()
      default: return renderHomePage()
    }
  }

  // Auth Screen - User Type Selection
  const renderAuthSelection = () => (
    <div className={`auth-container ${isRTL ? 'rtl' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="auth-background">
        <div className="auth-bg-shape shape-1"></div>
        <div className="auth-bg-shape shape-2"></div>
        <div className="auth-bg-shape shape-3"></div>
      </div>

      <div className="auth-content">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 2L15 8H9L12 2Z" fill="currentColor" />
              <rect x="10" y="8" width="4" height="14" fill="currentColor" />
            </svg>
          </div>
          <h1>{t.welcome}</h1>
          <h2 className="auth-brand">MyParking</h2>
        </div>

        <p className="auth-subtitle">{t.selectUserType}</p>

        <div className="auth-options">
          <button
            className="auth-option customer"
            onClick={() => setAuthScreen('customerRegister')}
          >
            <div className="auth-option-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>
            <h3>{t.customer}</h3>
            <p>{t.customerDesc}</p>
          </button>

          <button
            className="auth-option admin"
            onClick={() => setAuthScreen('adminLogin')}
          >
            <div className="auth-option-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 15C15.866 15 19 11.866 19 8C19 4.13401 15.866 1 12 1C8.13401 1 5 4.13401 5 8C5 11.866 8.13401 15 12 15Z" stroke="currentColor" strokeWidth="2" />
                <path d="M8.21 13.89L7 23L12 20L17 23L15.79 13.88" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3>{t.admin}</h3>
            <p>{t.adminDesc}</p>
          </button>
        </div>

        {/* Language selector */}
        <div className="auth-lang-selector">
          {languages.map(lang => (
            <button
              key={lang.code}
              className={`auth-lang-btn ${currentLang === lang.code ? 'active' : ''}`}
              onClick={() => setCurrentLang(lang.code)}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  // Customer Registration Screen
  const renderCustomerRegister = () => (
    <div className={`auth-container ${isRTL ? 'rtl' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="auth-background">
        <div className="auth-bg-shape shape-1"></div>
        <div className="auth-bg-shape shape-2"></div>
      </div>

      <div className="auth-content">
        <button className="auth-back-btn" onClick={goBackToSelection}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t.backToSelection}
        </button>

        <div className="auth-form-header">
          <h2>{t.createAccount}</h2>
          <p>{t.customer}</p>
        </div>

        {authError && <div className="auth-error">{authError}</div>}

        <div className="auth-form">
          <div className="auth-field">
            <label>{t.name}</label>
            <input
              type="text"
              placeholder={t.enterName}
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label>{t.phone}</label>
            <input
              type="tel"
              placeholder={t.enterMobile}
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label>{t.email}</label>
            <input
              type="email"
              placeholder={t.enterEmail}
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label>{t.password}</label>
            <input
              type="password"
              placeholder={t.enterPassword}
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label>{t.confirmPassword}</label>
            <input
              type="password"
              placeholder={t.confirmPassword}
              value={regConfirmPassword}
              onChange={(e) => setRegConfirmPassword(e.target.value)}
            />
          </div>

          <button className="auth-submit-btn" onClick={handleCustomerRegister}>
            {t.createAccount}
          </button>

          <p className="auth-switch">
            {t.alreadyHaveAccount}{' '}
            <button onClick={() => setAuthScreen('customerLogin')}>{t.signIn}</button>
          </p>
        </div>
      </div>
    </div>
  )

  // Customer Login Screen
  const renderCustomerLogin = () => (
    <div className={`auth-container ${isRTL ? 'rtl' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="auth-background">
        <div className="auth-bg-shape shape-1"></div>
        <div className="auth-bg-shape shape-2"></div>
      </div>

      <div className="auth-content">
        <button className="auth-back-btn" onClick={goBackToSelection}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t.backToSelection}
        </button>

        <div className="auth-form-header">
          <h2>{t.login}</h2>
          <p>{t.customer}</p>
        </div>

        {authError && <div className="auth-error">{authError}</div>}

        <div className="auth-form">
          <div className="auth-field">
            <label>{t.email}</label>
            <input
              type="email"
              placeholder={t.enterEmail}
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label>{t.password}</label>
            <input
              type="password"
              placeholder={t.enterPassword}
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
            />
          </div>

          <button className="auth-submit-btn" onClick={handleCustomerLogin}>
            {t.signIn}
          </button>

          <p className="auth-switch">
            {t.dontHaveAccount}{' '}
            <button onClick={() => setAuthScreen('customerRegister')}>{t.signUpNow}</button>
          </p>
        </div>
      </div>
    </div>
  )

  // Admin Login Screen
  const renderAdminLogin = () => (
    <div className={`auth-container ${isRTL ? 'rtl' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="auth-background admin-bg">
        <div className="auth-bg-shape shape-1"></div>
        <div className="auth-bg-shape shape-2"></div>
      </div>

      <div className="auth-content">
        <button className="auth-back-btn" onClick={goBackToSelection}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t.backToSelection}
        </button>

        <div className="auth-form-header admin">
          <div className="admin-icon">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 15C15.866 15 19 11.866 19 8C19 4.13401 15.866 1 12 1C8.13401 1 5 4.13401 5 8C5 11.866 8.13401 15 12 15Z" stroke="currentColor" strokeWidth="2" />
              <path d="M8.21 13.89L7 23L12 20L17 23L15.79 13.88" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2>{t.loginAsAdmin}</h2>
        </div>

        {authError && <div className="auth-error">{authError}</div>}

        <div className="auth-form">
          <div className="auth-field">
            <label>{t.username}</label>
            <input
              type="text"
              placeholder={t.enterUsername}
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label>{t.password}</label>
            <input
              type="password"
              placeholder={t.enterPassword}
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
            />
          </div>

          <button className="auth-submit-btn admin" onClick={handleAdminLogin}>
            {t.signIn}
          </button>
        </div>
      </div>
    </div>
  )

  // Render auth screens if not authenticated
  if (!isAuthenticated) {
    switch (authScreen) {
      case 'customerRegister':
        return renderCustomerRegister()
      case 'customerLogin':
        return renderCustomerLogin()
      case 'adminLogin':
        return renderAdminLogin()
      default:
        return renderAuthSelection()
    }
  }

  // Admin interface
  if (userType === 'admin') {
    // 100 parking slots total
    const TOTAL_SLOTS = 100
    const BLOCKED_SLOTS = 8 // Maintenance/reserved

    // Sample bookings data with more entries
    const allBookings = [
      // Today's bookings (2026-01-14)
      { id: 'BK1A2B3C4D', slotNumber: 5, name: 'Ahmed Hassan', email: 'ahmed@email.com', plate: 'DXB A 12345', startTime: '09:00', endTime: '11:00', duration: 2, date: '2026-01-14', timestamp: new Date('2026-01-14T09:00:00'), price: 40 },
      { id: 'BK2B3C4D5E', slotNumber: 12, name: 'Maria Garcia', email: 'maria@email.com', plate: 'ABU B 67890', startTime: '10:00', endTime: '14:00', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T10:00:00'), price: 80 },
      { id: 'BK3C4D5E6F', slotNumber: 23, name: 'John Smith', email: 'john@email.com', plate: 'SHJ C 11111', startTime: '14:00', endTime: '18:00', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T14:00:00'), price: 60 },
      { id: 'BK4D5E6F7G', slotNumber: 34, name: 'Fatima Al-Ali', email: 'fatima@email.com', plate: 'DXB D 22222', startTime: '08:00', endTime: '12:00', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T08:00:00'), price: 60 },
      { id: 'BK5E6F7G8H', slotNumber: 45, name: 'Alex Johnson', email: 'alex@email.com', plate: 'RAK E 33333', startTime: '12:00', endTime: '16:00', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T12:00:00'), price: 60 },
      { id: 'BK6F7G8H9I', slotNumber: 56, name: 'Sara Williams', email: 'sara@email.com', plate: 'FUJ F 44444', startTime: '15:00', endTime: '19:00', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T15:00:00'), price: 80 },
      { id: 'BK7G8H9I0J', slotNumber: 67, name: 'Omar Khan', email: 'omar@email.com', plate: 'AJM G 55555', startTime: '16:00', endTime: '20:00', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T16:00:00'), price: 80 },
      { id: 'BKNEW001', slotNumber: 8, name: 'Khalid Mansour', email: 'khalid@email.com', plate: 'DXB M 54321', startTime: '11:30', endTime: '15:30', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T11:30:00'), price: 60 },
      { id: 'BKNEW002', slotNumber: 19, name: 'Sophie Chen', email: 'sophie@email.com', plate: 'ABU N 11223', startTime: '13:00', endTime: '17:00', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T13:00:00'), price: 60 },
      { id: 'BKNEW003', slotNumber: 31, name: 'James Miller', email: 'james@email.com', plate: 'SHJ O 33445', startTime: '10:00', endTime: '12:00', duration: 2, date: '2026-01-14', timestamp: new Date('2026-01-14T10:00:00'), price: 30 },
      { id: 'BKNEW004', slotNumber: 42, name: 'Layla Ahmed', email: 'layla@email.com', plate: 'DXB P 55667', startTime: '14:30', endTime: '18:30', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T14:30:00'), price: 60 },
      { id: 'BKNEW005', slotNumber: 53, name: 'Robert Taylor', email: 'robert@email.com', plate: 'RAK Q 77889', startTime: '09:30', endTime: '13:30', duration: 4, date: '2026-01-14', timestamp: new Date('2026-01-14T09:30:00'), price: 60 },
      { id: 'BKNEW006', slotNumber: 64, name: 'Aisha Malik', email: 'aisha@email.com', plate: 'FUJ R 99001', startTime: '11:00', endTime: '14:00', duration: 3, date: '2026-01-14', timestamp: new Date('2026-01-14T11:00:00'), price: 45 },
      { id: 'BKNEW007', slotNumber: 75, name: 'Michael Lee', email: 'michael@email.com', plate: 'AJM S 22334', startTime: '15:00', endTime: '21:00', duration: 6, date: '2026-01-14', timestamp: new Date('2026-01-14T15:00:00'), price: 90 },
      { id: 'BKNEW008', slotNumber: 86, name: 'Noor Hassan', email: 'noor@email.com', plate: 'UAQ T 44556', startTime: '08:30', endTime: '10:30', duration: 2, date: '2026-01-14', timestamp: new Date('2026-01-14T08:30:00'), price: 30 },
      // Yesterday (2026-01-13)
      { id: 'BK8H9I0J1K', slotNumber: 78, name: 'Lisa Brown', email: 'lisa@email.com', plate: 'UAQ H 66666', startTime: '11:00', endTime: '13:00', duration: 2, date: '2026-01-13', timestamp: new Date('2026-01-13T11:00:00'), price: 30 },
      { id: 'BK9I0J1K2L', slotNumber: 89, name: 'Mohammed Ali', email: 'moh@email.com', plate: 'DXB I 77777', startTime: '09:00', endTime: '17:00', duration: 8, date: '2026-01-13', timestamp: new Date('2026-01-13T09:00:00'), price: 120 },
      { id: 'BKYES001', slotNumber: 14, name: 'Daniel Park', email: 'daniel@email.com', plate: 'DXB U 66778', startTime: '10:00', endTime: '14:00', duration: 4, date: '2026-01-13', timestamp: new Date('2026-01-13T10:00:00'), price: 60 },
      { id: 'BKYES002', slotNumber: 27, name: 'Zara Ibrahim', email: 'zara@email.com', plate: 'ABU V 88990', startTime: '14:00', endTime: '18:00', duration: 4, date: '2026-01-13', timestamp: new Date('2026-01-13T14:00:00'), price: 60 },
      // Older bookings
      { id: 'BK0J1K2L3M', slotNumber: 91, name: 'Emma Davis', email: 'emma@email.com', plate: 'SHJ J 88888', startTime: '10:00', endTime: '14:00', duration: 4, date: '2026-01-12', timestamp: new Date('2026-01-12T10:00:00'), price: 60 },
      { id: 'BK1K2L3M4N', slotNumber: 15, name: 'David Wilson', email: 'david@email.com', plate: 'DXB K 99999', startTime: '07:00', endTime: '09:00', duration: 2, date: '2026-01-10', timestamp: new Date('2026-01-10T07:00:00'), price: 30 },
      { id: 'BK2L3M4N5O', slotNumber: 28, name: 'Nina Patel', email: 'nina@email.com', plate: 'ABU L 10101', startTime: '13:00', endTime: '17:00', duration: 4, date: '2026-01-08', timestamp: new Date('2026-01-08T13:00:00'), price: 60 },
      { id: 'BKOLD001', slotNumber: 36, name: 'Thomas Green', email: 'thomas@email.com', plate: 'SHJ W 12121', startTime: '09:00', endTime: '12:00', duration: 3, date: '2026-01-07', timestamp: new Date('2026-01-07T09:00:00'), price: 45 },
      { id: 'BKOLD002', slotNumber: 48, name: 'Mariam Saeed', email: 'mariam@email.com', plate: 'RAK X 34343', startTime: '15:00', endTime: '19:00', duration: 4, date: '2026-01-05', timestamp: new Date('2026-01-05T15:00:00'), price: 60 },
      // DEMO OVERSTAY BOOKINGS - These have already expired!
      { id: 'BKOVERSTAY1', slotNumber: 15, name: 'Michael Brown', email: 'michael@email.com', plate: 'DXB X 99999', startTime: '08:00', endTime: '10:00', duration: 2, date: new Date().toISOString().split('T')[0], timestamp: new Date(), price: 30 },
      { id: 'BKOVERSTAY2', slotNumber: 42, name: 'Sarah Johnson', email: 'sarah@email.com', plate: 'ABU Y 55555', startTime: '09:00', endTime: '11:00', duration: 2, date: new Date().toISOString().split('T')[0], timestamp: new Date(), price: 30 },
      { id: 'BKOVERSTAY3', slotNumber: 78, name: 'David Lee', email: 'david@email.com', plate: 'SHJ Z 77777', startTime: '07:30', endTime: '09:30', duration: 2, date: new Date().toISOString().split('T')[0], timestamp: new Date(), price: 30 },
      // ADVANCE BOOKINGS - Tomorrow (2026-01-15)
      { id: 'BKADV001', slotNumber: 7, name: 'Hassan Ahmed', email: 'hassan@email.com', plate: 'DXB Y 11111', startTime: '15:00', endTime: '19:00', duration: 4, date: '2026-01-15', timestamp: new Date('2026-01-15T15:00:00'), price: 60 },
      { id: 'BKADV002', slotNumber: 35, name: 'Emily Watson', email: 'emily@email.com', plate: 'ABU Z 22222', startTime: '10:00', endTime: '14:00', duration: 4, date: '2026-01-15', timestamp: new Date('2026-01-15T10:00:00'), price: 60 },
      { id: 'BKADV003', slotNumber: 62, name: 'Ali Rashid', email: 'ali@email.com', plate: 'SHJ AA 33333', startTime: '09:00', endTime: '13:00', duration: 4, date: '2026-01-15', timestamp: new Date('2026-01-15T09:00:00'), price: 60 },
      // Add live bookings from customers
      ...liveBookings.map(b => ({
        ...b,
        timestamp: new Date(b.timestamp)
      }))
    ]

    // Blocked slot numbers (from state - dynamically managed)
    const blockedSlotNumbers = blockedSlots

    // Get all booked slots (demo + live bookings)
    const demoBookedSlots = [12, 23, 56] // Demo bookings
    const today = new Date().toISOString().split('T')[0] // Today's date
    const now = new Date()
    
    const allBookedSlots = allBookings.filter(b =>
      (b.date === '2026-01-14' && demoBookedSlots.includes(b.slotNumber)) ||
      b.date === '2026-01-15' || // Tomorrow's advance bookings (demo)
      b.date === today // Today's LIVE bookings
    )
    
    // Check for overstay bookings (end time has passed)
    const getBookingEndDateTime = (booking) => {
      const [hours, minutes] = booking.endTime.split(':').map(Number)
      const endDate = new Date(booking.date || today)
      endDate.setHours(hours, minutes, 0, 0)
      return endDate
    }
    
    const overstayBookings = allBookedSlots.filter(b => {
      if (!b.endTime) return false
      const endDateTime = getBookingEndDateTime(b)
      return now > endDateTime
    })
    
    const overstaySlotNumbers = overstayBookings.map(b => b.slotNumber)

    const bookedSlotNumbers = allBookedSlots
      .filter(b => !cancelledBookingSlots.includes(b.slotNumber))
      .map(b => b.slotNumber)
    const freeSlots = TOTAL_SLOTS - bookedSlotNumbers.length - blockedSlotNumbers.length

    // Check if a booking is overstay (expired)
    const isOverstay = (booking) => {
      if (!booking) return false
      const now = new Date()
      const todayStr = now.toISOString().split('T')[0]
      
      // Only check today's bookings for overstay
      if (booking.date !== todayStr) return false
      
      // Parse end time
      const [hours, minutes] = booking.endTime.split(':').map(Number)
      const endDateTime = new Date()
      endDateTime.setHours(hours, minutes, 0, 0)
      
      return now > endDateTime
    }

    // Generate slot data for the grid
    const slots = Array.from({ length: TOTAL_SLOTS }, (_, i) => {
      const slotNum = i + 1
      const booking = allBookedSlots.find(b => b.slotNumber === slotNum)
      const isBlocked = blockedSlotNumbers.includes(slotNum)
      const isCancelled = cancelledBookingSlots.includes(slotNum)
      const hasOverstay = booking && !isCancelled && isOverstay(booking)

      return {
        number: slotNum,
        status: isBlocked ? 'blocked' : hasOverstay ? 'overstay' : (booking && !isCancelled) ? 'booked' : 'free',
        booking: (booking && !isCancelled) ? booking : null,
        isOverstay: hasOverstay
      }
    })

    // Get all overstay slots for warning
    const overstaySlots = slots.filter(s => s.status === 'overstay')

    // Filter and sort bookings
    const filterBookings = (bookings) => {
      const now = new Date('2026-01-14T12:00:00') // Demo current time

      let filtered = bookings.filter(b => {
        // Time period filter
        if (bookingTimeFilter !== 'all') {
          const cutoffTime = new Date(now)
          if (bookingTimeFilter === '24h') {
            cutoffTime.setHours(cutoffTime.getHours() - 24)
          } else if (bookingTimeFilter === '7d') {
            cutoffTime.setDate(cutoffTime.getDate() - 7)
          } else if (bookingTimeFilter === '30d') {
            cutoffTime.setDate(cutoffTime.getDate() - 30)
          }
          if (b.timestamp < cutoffTime) return false
        }

        // Name search filter
        if (bookingSearchName && !b.name.toLowerCase().includes(bookingSearchName.toLowerCase())) {
          return false
        }

        // Plate search filter
        if (bookingSearchPlate && !b.plate.toLowerCase().includes(bookingSearchPlate.toLowerCase())) {
          return false
        }

        // Time search filter (searches in startTime, endTime, or date)
        if (bookingSearchTime) {
          const timeSearch = bookingSearchTime.toLowerCase()
          const matchesTime = b.startTime.includes(timeSearch) ||
            b.endTime.includes(timeSearch) ||
            b.date.includes(timeSearch)
          if (!matchesTime) return false
        }

        return true
      })

      // Sort bookings
      filtered.sort((a, b) => {
        switch (bookingSortBy) {
          case 'recent':
            return b.timestamp - a.timestamp // Most recent first
          case 'oldest':
            return a.timestamp - b.timestamp // Oldest first
          case 'name-asc':
            return a.name.localeCompare(b.name) // A-Z
          case 'name-desc':
            return b.name.localeCompare(a.name) // Z-A
          case 'price-high':
            return b.price - a.price // Highest price first
          case 'price-low':
            return a.price - b.price // Lowest price first
          default:
            return b.timestamp - a.timestamp
        }
      })

      return filtered
    }

    const filteredBookings = filterBookings(allBookings)
    const totalRevenue = filteredBookings.reduce((acc, b) => acc + b.price, 0)

    return (
      <div className="admin-app">
        <header className="admin-header">
          <div className="admin-header-left">
            <div className="admin-logo">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 2L15 8H9L12 2Z" fill="currentColor" />
                <rect x="10" y="8" width="4" height="14" fill="currentColor" />
              </svg>
              <span>Dubai Mall Parking</span>
            </div>
          </div>
          <div className="admin-header-right">
            <span className="admin-user">Welcome, {currentUser?.name}</span>
            <button className="logout-btn" onClick={handleLogout}>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M16 17L21 12L16 7M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Logout
            </button>
          </div>
        </header>

        {/* Tab Navigation */}
        <div className="admin-tabs">
          <button
            className={`admin-tab ${adminTab === 'overview' ? 'active' : ''}`}
            onClick={() => setAdminTab('overview')}
          >
            <svg viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="7" height="7" stroke="currentColor" strokeWidth="2" />
              <rect x="14" y="3" width="7" height="7" stroke="currentColor" strokeWidth="2" />
              <rect x="3" y="14" width="7" height="7" stroke="currentColor" strokeWidth="2" />
              <rect x="14" y="14" width="7" height="7" stroke="currentColor" strokeWidth="2" />
            </svg>
            Overview
          </button>
          <button
            className={`admin-tab ${adminTab === 'bookings' ? 'active' : ''}`}
            onClick={() => setAdminTab('bookings')}
          >
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M14 2V8H20M16 13H8M16 17H8M10 9H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Bookings
          </button>
        </div>

        <main className="admin-main">
          {/* OVERVIEW TAB */}
          {adminTab === 'overview' && (
            <>
              {/* Stats Summary */}
              <div className="admin-stats-row">
                <div className="admin-stat-card total">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none">
                      <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">{TOTAL_SLOTS}</span>
                    <span className="stat-label">Total Slots</span>
                  </div>
                </div>

                <div className="admin-stat-card booked">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M9 11L12 14L22 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">{bookedSlotNumbers.length}</span>
                    <span className="stat-label">Booked</span>
                  </div>
                </div>

                <div className="admin-stat-card blocked">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                      <path d="M4.93 4.93L19.07 19.07" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">{blockedSlotNumbers.length}</span>
                    <span className="stat-label">Blocked</span>
                  </div>
                </div>

                <div className="admin-stat-card free">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M22 11.08V12C21.9988 14.1564 21.3005 16.2547 20.0093 17.9818C18.7182 19.709 16.9033 20.9725 14.8354 21.5839C12.7674 22.1953 10.5573 22.1219 8.53447 21.3746C6.51168 20.6273 4.78465 19.2461 3.61096 17.4371C2.43727 15.628 1.87979 13.4881 2.02168 11.3363C2.16356 9.18455 2.99721 7.13631 4.39828 5.49706C5.79935 3.85781 7.69279 2.71537 9.79619 2.24013C11.8996 1.7649 14.1003 1.98232 16.07 2.85999" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M22 4L12 14.01L9 11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">{freeSlots}</span>
                    <span className="stat-label">Available</span>
                  </div>
                </div>
              </div>

              {/* Overstay Warning Panel */}
              {overstaySlots.length > 0 && (
                <div className="overstay-warning-panel">
                  <div className="overstay-warning-header">
                    <div className="overstay-warning-title">
                      <h3>OVERSTAY ALERT</h3>
                      <p>{overstaySlots.length} vehicle{overstaySlots.length > 1 ? 's' : ''} exceeded booking time</p>
                    </div>
                  </div>
                  <div className="overstay-list">
                    {overstaySlots.map(slot => (
                      <div key={slot.number} className="overstay-item">
                        <div className="overstay-slot-num">Slot #{slot.number}</div>
                        <div className="overstay-details">
                          <span className="overstay-name">{slot.booking?.name || 'Unknown'}</span>
                          <span className="overstay-plate">{slot.booking?.plate || 'N/A'}</span>
                        </div>
                        <div className="overstay-time">
                          <span className="ended-at">Ended: {slot.booking?.endTime}</span>
                        </div>
                        <button 
                          className="overstay-action-btn"
                          onClick={() => {
                            setShowSlotConfirmation(false)
                            setSlotActionType(null)
                            setSelectedSlotForAction(slot)
                          }}
                        >
                          Take Action
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Parking Slots Grid */}
              <section className="admin-section">
                <h2 className="admin-section-title">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
                    <path d="M3 9H21M9 21V9" stroke="currentColor" strokeWidth="2" />
                  </svg>
                  Parking Slots Overview
                </h2>

                {/* Slot Search */}
                <div className="slot-search-container">
                  <div className="slot-search-box">
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" />
                      <path d="M21 21L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <input
                      type="text"
                      placeholder="Search slot number (1-100)..."
                      value={slotSearchNumber}
                      onChange={(e) => setSlotSearchNumber(e.target.value.replace(/\D/g, ''))}
                    />
                    {slotSearchNumber && (
                      <button className="clear-slot-search" onClick={() => setSlotSearchNumber('')}>
                        <svg viewBox="0 0 24 24" fill="none">
                          <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                    )}
                  </div>
                  <p className="slot-search-hint">Click on any slot to block or unblock it</p>
                </div>

                <div className="slots-legend">
                  <div className="legend-item">
                    <span className="legend-dot free"></span>
                    <span>Free ({freeSlots})</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-dot booked"></span>
                    <span>Booked ({bookedSlotNumbers.length - overstaySlots.length})</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-dot overstay"></span>
                    <span>Overstay ({overstaySlots.length})</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-dot blocked"></span>
                    <span>Blocked ({blockedSlotNumbers.length})</span>
                  </div>
                </div>

                <div className="slots-grid">
                  {slots
                    .filter(slot => {
                      if (!slotSearchNumber) return true
                      return slot.number.toString().includes(slotSearchNumber)
                    })
                    .map(slot => (
                    <div
                      key={slot.number}
                      className={`slot-cell ${slot.status} ${slotSearchNumber && slot.number.toString() === slotSearchNumber ? 'highlighted' : ''}`}
                      title={
                        slot.status === 'booked' && slot.booking
                          ? `Slot ${slot.number}: ${slot.booking.name} - ${slot.booking.date} ${slot.booking.startTime}-${slot.booking.endTime}`
                          : slot.status === 'blocked'
                            ? `Slot ${slot.number}: Blocked - Click to unblock`
                            : `Slot ${slot.number}: Available - Click to block`
                      }
                      onClick={() => {
                        setShowSlotConfirmation(false)
                        setSlotActionType(null)
                        setSelectedSlotForAction(slot)
                      }}
                    >
                      <span className="slot-number">{slot.number}</span>
                      {slot.status === 'booked' && slot.booking && (
                        <span className="slot-booking-info">
                          <span className="booking-date">{slot.booking.date === '2026-01-14' ? 'Today' : 'Jan 15'}</span>
                          <span className="booking-time">{slot.booking.startTime}-{slot.booking.endTime}</span>
                        </span>
                      )}
                      {slot.status === 'blocked' && (
                        <span className="slot-blocked-icon">X</span>
                      )}
                    </div>
                  ))}
                </div>

                {slotSearchNumber && slots.filter(slot => slot.number.toString().includes(slotSearchNumber)).length === 0 && (
                  <div className="no-slots-found">
                    <p>No slot found with number "{slotSearchNumber}"</p>
                  </div>
                )}
              </section>

              {/* Slot Action Modal */}
              {selectedSlotForAction && (
                <>
                  <div className="modal-overlay" onClick={() => {
                    setSelectedSlotForAction(null)
                    setShowSlotConfirmation(false)
                    setSlotActionType(null)
                  }} />
                  <div className="slot-action-modal">
                    <div className="slot-action-header">
                      <h3>Slot #{selectedSlotForAction.number}</h3>
                      <button className="modal-close-btn" onClick={() => {
                        setSelectedSlotForAction(null)
                        setShowSlotConfirmation(false)
                        setSlotActionType(null)
                      }}>
                        <svg viewBox="0 0 24 24" fill="none">
                          <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                    <div className="slot-action-content">
                      <div className={`slot-status-display ${selectedSlotForAction.status}`}>
                        <span className="status-icon">
                          {selectedSlotForAction.status === 'free' && '●'}
                          {selectedSlotForAction.status === 'booked' && '●'}
                          {selectedSlotForAction.status === 'blocked' && '●'}
                          {selectedSlotForAction.status === 'overstay' && '●'}
                        </span>
                        <span className="status-text">
                          {selectedSlotForAction.status === 'free' && 'Available'}
                          {selectedSlotForAction.status === 'booked' && 'Currently Booked'}
                          {selectedSlotForAction.status === 'blocked' && 'Blocked'}
                          {selectedSlotForAction.status === 'overstay' && 'OVERSTAY'}
                        </span>
                      </div>

                      {selectedSlotForAction.status === 'booked' && selectedSlotForAction.booking && (
                        <div className="slot-booking-details">
                          <h4>Booking Details</h4>
                          <div className="booking-detail-row">
                            <span>Customer:</span>
                            <strong>{selectedSlotForAction.booking.name}</strong>
                          </div>
                          <div className="booking-detail-row">
                            <span>Plate:</span>
                            <strong>{selectedSlotForAction.booking.plate}</strong>
                          </div>
                          <div className="booking-detail-row">
                            <span>Time:</span>
                            <strong>{selectedSlotForAction.booking.startTime} - {selectedSlotForAction.booking.endTime}</strong>
                          </div>
                          <div className="booking-detail-row">
                            <span>Date:</span>
                            <strong>{selectedSlotForAction.booking.date}</strong>
                          </div>
                        </div>
                      )}

                      <div className="slot-actions">
                        {/* Confirmation Dialog for Booked Slots */}
                        {showSlotConfirmation ? (
                          <div className="slot-confirmation">
                            <div className="confirmation-warning">
                              <p>This slot has an active booking.</p>
                              <span>Are you sure you want to {slotActionType === 'free' ? 'cancel this booking and make it' : slotActionType} this slot?</span>
                            </div>
                            <div className="confirmation-buttons">
                              <button
                                className="confirm-btn cancel"
                                onClick={() => {
                                  setShowSlotConfirmation(false)
                                  setSlotActionType(null)
                                }}
                              >
                                No, Go Back
                              </button>
                              <button
                                className={`confirm-btn ${slotActionType === 'free' ? 'unblock' : slotActionType}`}
                                onClick={() => {
                                  if (slotActionType === 'block') {
                                    setBlockedSlots([...blockedSlots, selectedSlotForAction.number])
                                  } else if (slotActionType === 'free') {
                                    setCancelledBookingSlots([...cancelledBookingSlots, selectedSlotForAction.number])
                                  } else {
                                    setBlockedSlots(blockedSlots.filter(s => s !== selectedSlotForAction.number))
                                  }
                                  setShowSlotConfirmation(false)
                                  setSlotActionType(null)
                                  setSelectedSlotForAction(null)
                                }}
                              >
                                Yes, {slotActionType === 'block' ? 'Block' : slotActionType === 'free' ? 'Make Free' : 'Unblock'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {/* Free slots - direct action */}
                            {selectedSlotForAction.status === 'free' && (
                              <button
                                className="slot-action-btn block"
                                onClick={() => {
                                  setBlockedSlots([...blockedSlots, selectedSlotForAction.number])
                                  setSelectedSlotForAction(null)
                                }}
                              >
                                <svg viewBox="0 0 24 24" fill="none">
                                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                                  <path d="M4.93 4.93L19.07 19.07" stroke="currentColor" strokeWidth="2" />
                                </svg>
                                Block This Slot
                              </button>
                            )}

                            {/* Blocked slots - direct action */}
                            {selectedSlotForAction.status === 'blocked' && (
                              <button
                                className="slot-action-btn unblock"
                                onClick={() => {
                                  setBlockedSlots(blockedSlots.filter(s => s !== selectedSlotForAction.number))
                                  setSelectedSlotForAction(null)
                                }}
                              >
                                <svg viewBox="0 0 24 24" fill="none">
                                  <path d="M22 11.08V12C21.9988 14.1564 21.3005 16.2547 20.0093 17.9818C18.7182 19.709 16.9033 20.9725 14.8354 21.5839C12.7674 22.1953 10.5573 22.1219 8.53447 21.3746C6.51168 20.6273 4.78465 19.2461 3.61096 17.4371C2.43727 15.628 1.87979 13.4881 2.02168 11.3363C2.16356 9.18455 2.99721 7.13631 4.39828 5.49706C5.79935 3.85781 7.69279 2.71537 9.79619 2.24013C11.8996 1.7649 14.1003 1.98232 16.07 2.85999" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                  <path d="M22 4L12 14.01L9 11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                Unblock This Slot
                              </button>
                            )}

                            {/* Booked slots - with confirmation */}
                            {selectedSlotForAction.status === 'booked' && (
                              <>
                                <button
                                  className="slot-action-btn block"
                                  onClick={() => {
                                    setSlotActionType('block')
                                    setShowSlotConfirmation(true)
                                  }}
                                >
                                  <svg viewBox="0 0 24 24" fill="none">
                                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                                    <path d="M4.93 4.93L19.07 19.07" stroke="currentColor" strokeWidth="2" />
                                  </svg>
                                  Block This Slot
                                </button>
                                <button
                                  className="slot-action-btn unblock"
                                  onClick={() => {
                                    setSlotActionType('free')
                                    setShowSlotConfirmation(true)
                                  }}
                                >
                                  <svg viewBox="0 0 24 24" fill="none">
                                    <path d="M22 11.08V12C21.9988 14.1564 21.3005 16.2547 20.0093 17.9818C18.7182 19.709 16.9033 20.9725 14.8354 21.5839C12.7674 22.1953 10.5573 22.1219 8.53447 21.3746C6.51168 20.6273 4.78465 19.2461 3.61096 17.4371C2.43727 15.628 1.87979 13.4881 2.02168 11.3363C2.16356 9.18455 2.99721 7.13631 4.39828 5.49706C5.79935 3.85781 7.69279 2.71537 9.79619 2.24013C11.8996 1.7649 14.1003 1.98232 16.07 2.85999" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M22 4L12 14.01L9 11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  Make Free (Cancel Booking)
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Recent Bookings Section */}
              <section className="admin-section">
                <h2 className="admin-section-title">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                    <path d="M12 6V12L16 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  Recent Bookings ({allBookings.length} total)
                </h2>

                <div className="recent-bookings-list">
                  {[...allBookings]
                    .sort((a, b) => b.timestamp - a.timestamp)
                    .slice(0, 8)
                    .map(booking => (
                      <div key={booking.id} className="recent-booking-item">
                        <div className="recent-booking-slot">
                          <span className="slot-num">#{booking.slotNumber}</span>
                        </div>
                        <div className="recent-booking-info">
                          <div className="recent-booking-name">{booking.name}</div>
                          <div className="recent-booking-plate">{booking.plate}</div>
                        </div>
                        <div className="recent-booking-time">
                          <div className="booking-date">{booking.date}</div>
                          <div className="booking-hours">{booking.startTime} - {booking.endTime}</div>
                        </div>
                        <div className="recent-booking-duration">
                          <span className="duration-badge">{booking.duration}h</span>
                        </div>
                        <div className="recent-booking-price">
                          AED {booking.price}
                        </div>
                      </div>
                    ))}
                </div>

                <button
                  className="view-all-bookings-btn"
                  onClick={() => setAdminTab('bookings')}
                >
                  View All Bookings →
                </button>
              </section>
            </>
          )}

          {/* BOOKINGS TAB */}
          {adminTab === 'bookings' && (
            <section className="admin-section">
              <div className="bookings-header">
                <h2 className="admin-section-title">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  All Bookings ({filteredBookings.length})
                </h2>

                <div className="bookings-summary">
                  <span className="summary-revenue">Total Revenue: <strong>AED {totalRevenue}</strong></span>
                </div>
              </div>

              {/* Search Filters */}
              <div className="booking-search-filters">
                <div className="search-filter-group">
                  <label>
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" />
                    </svg>
                    Name
                  </label>
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={bookingSearchName}
                    onChange={(e) => setBookingSearchName(e.target.value)}
                  />
                </div>
                <div className="search-filter-group">
                  <label>
                    <svg viewBox="0 0 24 24" fill="none">
                      <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
                      <path d="M7 7H17M7 12H17M7 17H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    Plate Number
                  </label>
                  <input
                    type="text"
                    placeholder="Search by plate..."
                    value={bookingSearchPlate}
                    onChange={(e) => setBookingSearchPlate(e.target.value)}
                  />
                </div>
                <div className="search-filter-group">
                  <label>
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                      <path d="M12 6V12L16 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    Date/Time
                  </label>
                  <input
                    type="text"
                    placeholder="Search date or time..."
                    value={bookingSearchTime}
                    onChange={(e) => setBookingSearchTime(e.target.value)}
                  />
                </div>
                {(bookingSearchName || bookingSearchPlate || bookingSearchTime) && (
                  <button
                    className="clear-search-btn"
                    onClick={() => {
                      setBookingSearchName('')
                      setBookingSearchPlate('')
                      setBookingSearchTime('')
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Filters Row */}
              <div className="filters-row">
                <div className="time-filter-bar">
                  <button
                    className={`time-filter-btn ${bookingTimeFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setBookingTimeFilter('all')}
                  >
                    All Time
                  </button>
                  <button
                    className={`time-filter-btn ${bookingTimeFilter === '24h' ? 'active' : ''}`}
                    onClick={() => setBookingTimeFilter('24h')}
                  >
                    Last 24 Hours
                  </button>
                  <button
                    className={`time-filter-btn ${bookingTimeFilter === '7d' ? 'active' : ''}`}
                    onClick={() => setBookingTimeFilter('7d')}
                  >
                    Last 7 Days
                  </button>
                  <button
                    className={`time-filter-btn ${bookingTimeFilter === '30d' ? 'active' : ''}`}
                    onClick={() => setBookingTimeFilter('30d')}
                  >
                    Last 30 Days
                  </button>
                </div>
                <div className="sort-dropdown">
                  <label>Sort by:</label>
                  <select value={bookingSortBy} onChange={(e) => setBookingSortBy(e.target.value)}>
                    <option value="recent">Most Recent</option>
                    <option value="oldest">Oldest First</option>
                    <option value="name-asc">Name (A-Z)</option>
                    <option value="name-desc">Name (Z-A)</option>
                    <option value="price-high">Price (High-Low)</option>
                    <option value="price-low">Price (Low-High)</option>
                  </select>
                </div>
              </div>

              {/* Bookings Table List */}
              <div className="bookings-table-container">
                <div className="bookings-table-header">
                  <div className="table-col col-id">Booking ID</div>
                  <div className="table-col col-name">Name</div>
                  <div className="table-col col-plate">Plate</div>
                  <div className="table-col col-email">Email</div>
                  <div className="table-col col-slot">Slot</div>
                  <div className="table-col col-datetime">Date & Time</div>
                  <div className="table-col col-duration">Duration</div>
                  <div className="table-col col-price">Price</div>
                </div>
                <div className="bookings-table-body">
                  {filteredBookings.map(booking => (
                    <div key={booking.id} className="bookings-table-row">
                      <div className="table-col col-id">
                        <span className="booking-id-tag">{booking.id}</span>
                      </div>
                      <div className="table-col col-name">{booking.name}</div>
                      <div className="table-col col-plate">
                        <span className="plate-tag">{booking.plate}</span>
                      </div>
                      <div className="table-col col-email">{booking.email}</div>
                      <div className="table-col col-slot">
                        <span className="slot-badge">#{booking.slotNumber}</span>
                      </div>
                      <div className="table-col col-datetime">
                        <div className="datetime-info">
                          <span className="date">{booking.date}</span>
                          <span className="time">{booking.startTime} - {booking.endTime}</span>
                        </div>
                      </div>
                      <div className="table-col col-duration">{booking.duration}h</div>
                      <div className="table-col col-price">
                        <span className="price-tag">AED {booking.price}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {filteredBookings.length === 0 && (
                  <div className="no-bookings">
                    <svg viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                      <path d="M8 15C8 15 9.5 17 12 17C14.5 17 16 15 16 15M9 9H9.01M15 9H15.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <p>No bookings found for this time period</p>
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    )
  }

  // Customer interface (existing app)
  return (
    <div className={`app ${isRTL ? 'rtl' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {showSideMenu && <div className="menu-overlay" onClick={() => setShowSideMenu(false)} />}

      <nav className={`side-menu ${showSideMenu ? 'open' : ''}`}>
        <div className="side-menu-header">
          <div className="side-menu-logo">
            <span className="logo-icon">
              <svg viewBox="0 0 24 24" fill="none"><path d="M12 2L15 8H9L12 2Z" fill="currentColor" /><rect x="10" y="8" width="4" height="14" fill="currentColor" /></svg>
            </span>
            <span>{currentLang === 'ar' ? t.myParking : 'MyParking'}</span>
          </div>
          <button className="close-menu-btn" onClick={() => setShowSideMenu(false)}>
            <svg viewBox="0 0 24 24" fill="none"><path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
        <div className="side-menu-items">
          {menuItems.map((item) => (
            <button key={item.key} className={`side-menu-item ${currentPage === item.key ? 'active' : ''}`} onClick={() => navigateTo(item.key)}>
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <header className="header">
        <button className="menu-btn" onClick={() => setShowSideMenu(true)}>
          <span></span><span></span><span></span>
        </button>
        <div className="logo">
          <span className="logo-my">{currentLang === 'ar' ? '' : 'MY'}</span>
          <span className="logo-icon">
            <svg viewBox="0 0 24 24" fill="none"><path d="M12 2L15 8H9L12 2Z" fill="currentColor" /><rect x="10" y="8" width="4" height="14" fill="currentColor" /></svg>
          </span>
          <span className="logo-parking">{currentLang === 'ar' ? t.myParking : 'PARKING'}</span>
        </div>
        <div className="lang-selector">
          <button className="lang-btn" onClick={() => setShowLangMenu(!showLangMenu)}>
            {languages.find(l => l.code === currentLang)?.label}
            <svg viewBox="0 0 24 24" fill="none" className={showLangMenu ? 'rotated' : ''}><path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {showLangMenu && (
            <div className="lang-menu">
              {languages.map((lang) => (
                <button key={lang.code} className={`lang-option ${currentLang === lang.code ? 'active' : ''}`} onClick={() => handleLangChange(lang.code)}>
                  {lang.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {renderCurrentPage()}
    </div>
  )
}

export default App
