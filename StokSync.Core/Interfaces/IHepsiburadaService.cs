using StokSync.Core.DTOs;

namespace StokSync.Core.Interfaces;

public interface IHepsiburadaService
{
    Task<List<HepsiburadaProduct>> GetProductsAsync(string username, string password, string merchantId);
    Task<bool> UpdateStockAsync(string username, string password, string merchantId, string merchantSku, int availableStock);
    Task<List<HepsiburadaOrder>> GetOrdersAsync(string username, string password, string merchantId, DateTime? beginDate = null, DateTime? endDate = null);
    Task<bool> ApproveOrderAsync(string username, string password, string merchantId, string orderNumber);
}
