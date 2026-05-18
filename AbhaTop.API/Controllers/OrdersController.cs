using AbhaTop.Application.DTOs;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin,Employee")]
    public class AdminOrdersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AdminOrdersController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet("pending-orders")]
        public async Task<IActionResult> GetPendingOrders()
        {
            var orders = await _context.Orders
                .Include(o => o.User)
                .Include(o => o.OrderItems)
                .Where(o => o.PaymentStatus == "Paid" && o.Status == "Processing")
                .OrderByDescending(o => o.OrderNumber)
                .ToListAsync();

            var resultList = new List<AdminOrderListDto>();

            foreach (var order in orders)
            {
                var orderDto = new AdminOrderListDto
                {
                    OrderNumber = order.OrderNumber,
                    OrderStatus = order.Status,
                    PaymentStatus = order.PaymentStatus,
                    GrandTotal = order.GrandTotal,
                    CustomerName = order.User?.FullName ?? "مستخدم غير معروف",
                    CustomerPhone = order.User?.PhoneNumber ?? "لا يوجد رقم هاتف"
                };

                foreach (var item in order.OrderItems)
                {
                    if (item.EntityType == "Product")
                    {
                        var product = await _context.Souvenirs.FindAsync(item.EntityId);
                        if (product != null)
                        {
                            // 💡 تعديل: بنضيف حقل الـ Quantity هنا عشان يظهر للأدمن في الـ Front
                            orderDto.Items.Add(new AdminOrderItemDetailDto
                            {
                                ProductId = product.Id,
                                ProductNameAr = product.TitleAr,
                                ProductNameEn = product.TitleEn,
                                ProductImage = product.MainImage,
                                Price = item.FinalPrice,
                                Quantity = item.Quantity // 👈 إرسال الكمية المطلوبة للفرونت
                            });
                        }
                    }
                }

                resultList.Add(orderDto);
            }

            return Ok(resultList);
        }

        [HttpPut("update-status/{orderNumber}")]
        public async Task<IActionResult> UpdateStatus(int orderNumber, [FromBody] UpdateOrderStatusDto dto)
        {
            var order = await _context.Orders
                .Include(o => o.OrderItems)
                .FirstOrDefaultAsync(o => o.OrderNumber == orderNumber);

            if (order == null) return NotFound(new { Message = "Order not found" });

            if (dto.NewStatus != "Completed" && dto.NewStatus != "Canceled")
            {
                return BadRequest(new { Message = "Invalid status. Allowed values are 'Completed' or 'Canceled'" });
            }

            // 💡 تصليح مشكلة ارتجاع المخزن بالكمية الحقيقية الكاملة عند الإلغاء
            if (dto.NewStatus == "Canceled" && order.Status != "Canceled")
            {
                foreach (var item in order.OrderItems)
                {
                    if (item.EntityType == "Product")
                    {
                        var product = await _context.Souvenirs.FindAsync(item.EntityId);
                        if (product != null)
                        {
                            // 🚀 التصليح السحري: بنزود المخزن بـ item.Quantity الفعلية (سواء 2 أو 5 أو 10) مش +1 ثابتة
                            product.Stock += item.Quantity;
                            _context.Souvenirs.Update(product);
                        }
                    }
                }
            }

            order.Status = dto.NewStatus;

            _context.Orders.Update(order);
            await _context.SaveChangesAsync();

            return Ok(new { Message = $"Order status updated to {dto.NewStatus} successfully and full stock quantity rolled back if canceled." });
        }
    }
}