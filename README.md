Here's the improved `README.md` file, incorporating the new content while maintaining the existing structure and information:

# AbhaTop - Tourism Platform API ???

> A comprehensive .NET 9 backend API for managing tourism experiences in Abha, Saudi Arabia. Features destinations, festivals, heritage stays, bookings, and e-commerce functionality.

**Repository:** [NermeenNoaman/AbhaTop](https://github.com/NermeenNoaman/AbhaTop)  
**Current Branch:** Hamsa  
**.NET Version:** 9  

---

## ?? Table of Contents

- [Features](#features)
- [Project Architecture](#project-architecture)
- [Technology Stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Project Structure](#project-structure)
- [Core Modules](#core-modules)
  - [Authentication](#authentication)
  - [Booking System](#booking-system)
  - [Destinations](#destinations)
  - [Heritage Stays](#heritage-stays)
  - [Festivals](#festivals)
  - [Souvenirs & Shopping](#souvenirs--shopping)
  - [Photos Management](#photos-management)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [DTOs Reference](#dtos-reference)
- [Error Handling](#error-handling)
- [Contributing](#contributing)
- [License](#license)
- [Support](#support)
- [Roadmap](#roadmap)
- [Team](#team)

---

## ? Features

### Tourism Management
- ??? **Destinations**: Browse tourist destinations with guides
- ?? **Festivals**: Cultural events and celebrations
- ?? **Heritage Stays**: Traditional accommodations
- ?? **Transportation**: Booking transportation services

### Booking System
- ?? **Date-Based Bookings**: Book destinations and heritage stays
- ? **Availability Check**: Real-time availability checking
- ?? **Transaction Support**: ACID-compliant bookings
- ?? **Booking Status Tracking**: Monitor booking lifecycle
- ?? **Payment Methods**: Multiple payment options

### E-Commerce
- ??? **Souvenir Store**: Browse and purchase local souvenirs
- ?? **Shopping Cart**: Full cart management
- ?? **Product Photos**: Multiple images per product

### User Management
- ?? **Role-Based Access Control**: Admin, Employee, Tourist
- ?? **JWT Authentication**: Secure token-based authentication
- ?? **Password Management**: Change password functionality
- ?? **User Profiles**: Complete user information

### Admin Features
- ?? **Content Management**: Create/edit destinations, festivals, stays
- ?? **Employee Management**: Create employee accounts
- ?? **Analytics**: View bookings and statistics

---

## ??? Project Architecture

AbhaTop/
??? AbhaTop.API/                          # REST API Layer
?   ??? Controllers/
?   ?   ??? BookingsController.cs         # Booking endpoints
?   ?   ??? DestinationsController.cs     # Destination endpoints
?   ?   ??? HeritageStaysController.cs    # Heritage stay endpoints
?   ?   ??? FestivalsController.cs        # Festival endpoints
?   ?   ??? AuthController.cs             # Authentication endpoints
?   ?   ??? [Other Controllers]
?   ??? Program.cs                         # Startup & DI configuration
?   ??? appsettings.json                   # Configuration
?
??? AbhaTop.Application/                  # Business Logic Layer
?   ??? DTOs/
?   ?   ??? Bookings/
?   ?   ?   ??? DestinationBookingCreateDTO.cs
?   ?   ?   ??? HeritageStayBookingCreateDTO.cs
?   ?   ?   ??? BookingResponseDTO.cs
?   ?   ?   ??? BookedDatesDTO.cs
?   ?   ??? Auth/
?   ?   ?   ??? LoginDto.cs
?   ?   ?   ??? RegisterDto.cs
?   ?   ?   ??? AuthResponseDto.cs
?   ?   ??? [Other DTOs]
?   ??? Mapping/
?       ??? MappingProfile.cs              # AutoMapper configuration
?
??? AbhaTop.Domain/                       # Core Domain Layer
?   ??? Models/
?   ?   ??? Entities/
?   ?   ?   ??? Booking.cs
?   ?   ?   ??? BookingDetail.cs
?   ?   ?   ??? Destination.cs
?   ?   ?   ??? HeritageStay.cs
?   ?   ?   ??? Festival.cs
?   ?   ?   ??? Transportation.cs
?   ?   ?   ??? [Other Entities]
?   ?   ??? ApplicationUser.cs
?   ?   ??? ApplicationRole.cs
?   ??? Interfaces/
?       ??? IBookingRepository.cs
?       ??? IDestinationRepository.cs
?       ??? IHeritageStayRepository.cs
?       ??? [Other Repositories]
?
??? AbhaTop.Infrastructure/               # Data Access Layer
    ??? Data/
    ?   ??? ApplicationDbContext.cs        # EF Core DbContext
    ??? Repositories/
    ?   ??? BookingRepository.cs
    ?   ??? DestinationRepository.cs
    ?   ??? HeritageStayRepository.cs
    ?   ??? GenericRepository.cs
    ?   ??? [Other Repositories]
    ??? Migrations/
        ??? [Database Migrations]

---

## ??? Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| .NET | 9 | Runtime Framework |
| Entity Framework Core | Latest | ORM |
| ASP.NET Core | 9 | Web API Framework |
| SQL Server | Latest | Database |
| AutoMapper | Latest | DTO Mapping |
| JWT | Standard | Authentication |
| Identity | Built-in | User Management |

---

## ?? Prerequisites

- **Runtime**: .NET 9 SDK or later
- **Database**: SQL Server (2019 or later)
- **IDE**: Visual Studio 2022 (recommended)
- **Git**: Latest version
- **Node.js**: (Optional, if frontend required)

---

## ?? Installation & Setup

### 1. Clone the Repository

git clone https://github.com/NermeenNoaman/AbhaTop.git
cd AbhaTop
git checkout Hamsa

### 2. Restore Dependencies

dotnet restore

### 3. Configure Database Connection

Update `appsettings.json` in `AbhaTop.API`:

{
  "ConnectionStrings": {
    "DefaultConnection": "Server=YOUR_SERVER;Database=AbhaTop;Trusted_Connection=true;Encrypt=false;"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information"
    }
  },
  "JWT": {
    "Key": "your-secret-key-minimum-32-characters",
    "Issuer": "AbhaTop",
    "Audience": "AbhaTopUsers",
    "ExpirationMinutes": 60
  }
}

### 4. Apply Database Migrations

cd AbhaTop.API
dotnet ef database update --project ../AbhaTop.Infrastructure

Or create a new migration:

dotnet ef migrations add InitialCreate --project ../AbhaTop.Infrastructure
dotnet ef database update --project ../AbhaTop.Infrastructure

### 5. Build the Solution

dotnet build

### 6. Run the API

cd AbhaTop.API
dotnet run

The API will be available at: `https://localhost:7000` or configured port.

---

## ?? Project Structure Details

### Core Entities

#### ?? Booking System

// Main Booking Entity
Booking
??? BookingNumber (PK)
??? UserId (FK)
??? TotalAmount
??? BookingDate
??? StartDate
??? EndDate
??? PaymentMethod
??? Status (Pending, Confirmed, Cancelled)
??? Notes
??? Collections
    ??? BookingDetails ? BookingDetail[]
    ??? BookingStatuses ? BookingStatus[]
    ??? Invoices ? Invoice[]
    ??? Reviews ? Review[]

// Booking Details (one per booked entity)
BookingDetail
??? Id (PK)
??? BookingNumber (FK)
??? EntityId (FK to Destination/HeritageStay)
??? EntityType (Destination or HeritageStay)
??? Quantity
??? UnitPrice
??? BookingNumberNavigation ? Booking

#### ??? Destination

Destination
??? Id (PK)
??? TitleAr, TitleEn
??? DescriptionAr, DescriptionEn
??? LocationAr, LocationEn
??? MainPhoto
??? Price
??? GuideId (FK)
??? DurationInDays (nullable)
??? IsDeleted
??? Collections
    ??? BookingDetails ? BookingDetail[]
    ??? Guide ? Guide

#### ?? HeritageStay

HeritageStay
??? Id (PK)
??? TitleAr, TitleEn
??? DescriptionAr, DescriptionEn
??? LocationAr, LocationEn
??? MainImage
??? PricePerNight
??? MaxGuests
??? IsDeleted
??? Collections
    ??? BookingDetails ? BookingDetail[]

---

## ?? Core Modules

### Authentication

**Endpoints:**
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/create-employee` - Create employee (Admin only)

**DTOs:**

// Login Request
LoginDto
{
  Email: string
  Password: string
}

// Login Response
AuthResponseDto
{
  Id: int
  Email: string
  UserName: string
  Token: string
  Roles: string[]
}

// Register Request
RegisterDto
{
  UserName: string
  Email: string
  Password: string
  ConfirmPassword: string
}

**Roles:**
- `Admin` - Full system access
- `Employee` - Content management
- `Tourist` - Browse and book

---

### ?? Booking System

**Features:**
- Real-time availability checking
- Transaction-safe booking operations
- Support for Destinations and Heritage Stays
- Flexible date-based bookings

**Main Methods:**

// Book a destination
BookDestinationAsync(Booking booking, BookingDetail detail)

// Book a heritage stay
BookHeritageStayAsync(Booking booking, BookingDetail detail)

// Check availability
IsDestinationAvailableAsync(int destinationId, DateOnly startDate, DateOnly endDate)
IsHeritageStayAvailableAsync(int heritageStayId, DateOnly startDate, DateOnly endDate)

// Get booked dates
GetBookedDatesForDestinationAsync(int destinationId)
GetBookedDatesForHeritageStayAsync(int heritageStayId)

// Get user bookings
GetUserBookingsAsync(int userId)

**DTOs:**

// Destination Booking Request
DestinationBookingCreateDTO
{
  DestinationId: int
  StartDate: DateOnly
  PaymentMethod: string
  Notes: string (optional)
}

// Heritage Stay Booking Request
HeritageStayBookingCreateDTO
{
  HeritageStayId: int
  StartDate: DateOnly
  EndDate: DateOnly
  NumberOfGuests: int
  PaymentMethod: string
  Notes: string (optional)
}

// Booking Response
BookingResponseDTO
{
  BookingNumber: int
  UserId: int
  TotalAmount: decimal
  BookingDate: DateOnly
  StartDate: DateOnly
  EndDate: DateOnly
  PaymentMethod: string
  Status: string
  Notes: string
  BookingDetails: BookingDetail[]
}

// Booked Dates Response
BookedDatesDTO
{
  StartDate: DateOnly
  EndDate: DateOnly
}

---

### ??? Destinations

**Endpoints:**
- `GET /api/destinations` - List all destinations
- `GET /api/destinations/{id}` - Get destination details
- `POST /api/destinations` - Create destination (Admin/Employee)
- `PUT /api/destinations/{id}` - Update destination (Admin/Employee)
- `DELETE /api/destinations/{id}` - Delete destination (Admin)
- `GET /api/destinations/{id}/booked-dates` - Get booked dates

---

### ?? Heritage Stays

**Endpoints:**
- `GET /api/heritageStays` - List all heritage stays
- `GET /api/heritageStays/{id}` - Get heritage stay details
- `POST /api/heritageStays` - Create heritage stay (Admin/Employee)
- `PUT /api/heritageStays/{id}` - Update heritage stay (Admin/Employee)
- `DELETE /api/heritageStays/{id}` - Delete heritage stay (Admin)
- `GET /api/heritageStays/{id}/booked-dates` - Get booked dates

---

### ?? Festivals

**Features:**
- Bilingual support (Arabic & English)
- Date range support (StartDate - EndDate)
- Ticket pricing
- Age range information

**Endpoints:**
- `GET /api/festivals` - List all festivals
- `POST /api/festivals` - Create festival (Admin/Employee)
- `PUT /api/festivals/{id}` - Update festival
- `DELETE /api/festivals/{id}` - Delete festival

---

### ??? Souvenirs & Shopping

**Features:**
- Product browsing
- Shopping cart management
- Multiple items per cart
- Price calculations

**Endpoints:**
- `GET /api/souvenirs` - List all souvenirs
- `POST /api/cart/items` - Add to cart
- `GET /api/cart` - View cart
- `PUT /api/cart/items/{id}` - Update quantity
- `DELETE /api/cart/items/{id}` - Remove from cart

---

### ?? Photos Management

**System:**
- Generic `EntitiesPhoto` table
- Support for multiple entity types
- URL-based photo storage
- Soft delete support

**Supported Entity Types:**
- Destination
- Festival
- HeritageStay
- Transportation

**Future Enhancement:**
Enable relationships between `EntitiesPhoto` and entities (currently commented out).

---

## ?? API Endpoints

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ? | Register new user |
| POST | `/api/auth/login` | ? | User login |
| POST | `/api/auth/change-password` | ? | Change password |
| POST | `/api/auth/create-employee` | ? Admin | Create employee |

### Bookings

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/bookings/destination` | ? | Book destination |
| POST | `/api/bookings/heritageStay` | ? | Book heritage stay |
| GET | `/api/bookings/user` | ? | Get user bookings |
| GET | `/api/bookings/{id}` | ? | Get booking details |

### Destinations

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/destinations` | ? | List destinations |
| GET | `/api/destinations/{id}` | ? | Get destination |
| GET | `/api/destinations/{id}/booked-dates` | ? | Get booked dates |
| POST | `/api/destinations` | ? Emp | Create |
| PUT | `/api/destinations/{id}` | ? Emp | Update |
| DELETE | `/api/destinations/{id}` | ? Admin | Delete |

### Heritage Stays

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/heritageStays` | ? | List stays |
| GET | `/api/heritageStays/{id}` | ? | Get stay |
| GET | `/api/heritageStays/{id}/booked-dates` | ? | Get booked dates |
| POST | `/api/heritageStays` | ? Emp | Create |
| PUT | `/api/heritageStays/{id}` | ? Emp | Update |
| DELETE | `/api/heritageStays/{id}` | ? Admin | Delete |

### Festivals

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/festivals` | ? | List festivals |
| POST | `/api/festivals` | ? Emp | Create festival |
| PUT | `/api/festivals/{id}` | ? Emp | Update festival |
| DELETE | `/api/festivals/{id}` | ? Admin | Delete festival |

### Souvenirs

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/souvenirs` | ? | List souvenirs |
| POST | `/api/souvenirs` | ? Emp | Create souvenir |
| PUT | `/api/souvenirs/{id}` | ? Emp | Update souvenir |
| DELETE | `/api/souvenirs/{id}` | ? Admin | Delete souvenir |

### Shopping Cart

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/cart` | ? | Get cart |
| POST | `/api/cart/items` | ? | Add item |
| PUT | `/api/cart/items/{id}` | ? | Update quantity |
| DELETE | `/api/cart/items/{id}` | ? | Remove item |

---

## ?? Database Schema

### Key Tables

???????????????????????????????????????????????????
?                   BOOKINGS                       ?
???????????????????????????????????????????????????
? BookingNumber (PK)                              ?
? UserId (FK ? AspNetUsers)                       ?
? TotalAmount                                     ?
? BookingDate, StartDate, EndDate                 ?
? PaymentMethod, Status, Notes                    ?
???????????????????????????????????????????????????
         ?
         ??? BookingDetail (1:N)
         ??? BookingStatus (1:N)
         ??? Invoice (1:N)
         ??? Review (1:N)

???????????????????????????????????????????????????
?              DESTINATIONS                        ?
???????????????????????????????????????????????????
? Id (PK)                                         ?
? TitleAr, TitleEn                                ?
? DescriptionAr, DescriptionEn                    ?
? LocationAr, LocationEn                          ?
? MainPhoto, Price, GuideId (FK)                  ?
? DurationInDays, IsDeleted                       ?
???????????????????????????????????????????????????
         ?
         ??? BookingDetail (1:N)

???????????????????????????????????????????????????
?             HERITAGE_STAYS                       ?
???????????????????????????????????????????????????
? Id (PK)                                         ?
? TitleAr, TitleEn                                ?
? DescriptionAr, DescriptionEn                    ?
? LocationAr, LocationEn                          ?
? MainImage, PricePerNight, MaxGuests             ?
? IsDeleted                                       ?
???????????????????????????????????????????????????
         ?
         ??? BookingDetail (1:N)

???????????????????????????????????????????????????
?            ENTITIES_PHOTOS                       ?
???????????????????????????????????????????????????
? Id (PK)                                         ?
? EntityId, EntityType (Destination, Festival...) ?
? Title, Photo (URL), Description                 ?
? IsDeleted, MediaType                            ?
???????????????????????????????????????????????????

---

## ?? DTOs Reference

### Booking DTOs

| DTO | Purpose | Properties |
|-----|---------|-----------|
| `DestinationBookingCreateDTO` | Create destination booking | DestinationId, StartDate, PaymentMethod, Notes |
| `HeritageStayBookingCreateDTO` | Create heritage stay booking | HeritageStayId, StartDate, EndDate, NumberOfGuests, PaymentMethod, Notes |
| `BookingResponseDTO` | Booking response | BookingNumber, TotalAmount, Dates, Status, Details |
| `BookedDatesDTO` | Booked date ranges | StartDate, EndDate |

### Authentication DTOs

| DTO | Purpose |
|-----|---------|
| `LoginDto` | User login request |
| `RegisterDto` | User registration request |
| `AuthResponseDto` | Authentication response with token |
| `ChangePasswordDto` | Password change request |
| `CreateEmployeeDto` | Employee account creation |

---

## ?? Error Handling

The API returns standard HTTP status codes:

| Status | Meaning | Example |
|--------|---------|---------|
| `200 OK` | Success | Booking created |
| `201 Created` | Resource created | New destination added |
| `400 Bad Request` | Invalid input | Missing required fields |
| `401 Unauthorized` | Auth required | Missing JWT token |
| `403 Forbidden` | Permission denied | Non-admin delete attempt |
| `404 Not Found` | Resource not found | Booking not found |
| `409 Conflict` | Business logic error | Booking overlaps with existing |
| `500 Internal Server Error` | Server error | Database connection issue |

---

## ?? Contributing

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/YourFeature`
3. **Commit** your changes: `git commit -m 'Add YourFeature'`
4. **Push** to the branch: `git push origin feature/YourFeature`
5. **Open** a Pull Request

### Code Standards

- Follow C# naming conventions
- Use meaningful variable names
- Add XML documentation to public methods
- Write unit tests for new features
- Keep methods focused and short

---

## ?? License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## ?? Support

For issues, questions, or contributions, please:

1. **GitHub Issues**: Open an issue on the repository
2. **Email**: Contact the team
3. **Documentation**: Check the project wiki

---

## ?? Roadmap

- [ ] Mobile app integration
- [ ] Advanced search and filters
- [ ] Review and rating system enhancements
- [ ] Payment gateway integration
- [ ] Multi-language support expansion
- [ ] Analytics dashboard
- [ ] Real-time notifications
- [ ] Recommendation engine

---

## ?? Team

- **Repository Owner**: [NermeenNoaman](https://github.com/NermeenNoaman)
- **Current Branch**: Hamsa
- **Contributors**: Open for contributions

---

**Built with ?? for Abha Tourism | .NET 9 | Entity Framework Core**

Last Updated: May 15, 2026

This version of the README.md file maintains the original structure while integrating the new content seamlessly, ensuring clarity and coherence throughout the document.