import { useState } from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import { 
  ArrowLeft,
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Building2,
  Briefcase,
  DollarSign,
  CalendarX,
  CheckCircle,
  Clock,
  TrendingUp,
  FileText,
  Banknote,
  Receipt,
  CreditCard
} from "lucide-react";
import { User, Department, LeaveRequest, Attendance, PaymentRecord } from "@shared/schema";
import { Link } from "wouter";

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const employeeId = parseInt(id || "0");
  
  // Fetch employee data
  const { data: employee, isLoading: isLoadingEmployee } = useQuery<User>({
    queryKey: [`/api/employees/${employeeId}`],
    enabled: !!employeeId,
  });

  // Fetch departments data
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  // Fetch employee's leave requests
  const { data: leaveRequests = [] } = useQuery<LeaveRequest[]>({
    queryKey: [`/api/leave-requests`],
    select: (data) => data.filter(req => req.userId === employeeId),
  });

  // Fetch employee's attendance records
  const { data: attendanceRecords = [] } = useQuery<Attendance[]>({
    queryKey: [`/api/attendance`],
    select: (data) => data.filter(record => record.userId === employeeId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10), // Last 10 attendance records
  });

  // Fetch employee's payment records
  const { data: paymentRecords = [] } = useQuery<PaymentRecord[]>({
    queryKey: [`/api/payment-records`],
    select: (data) => data.filter(record => record.employeeId === employeeId)
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()),
  });

  if (isLoadingEmployee) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin h-8 w-8 border-4 border-teal-600 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-600">Loading employee details...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!employee) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <UserIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Employee Not Found</h2>
            <p className="text-gray-600 mb-4">The employee you're looking for doesn't exist or has been removed.</p>
            <Link href="/payroll">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Payroll
              </Button>
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  const department = departments.find(dept => dept.id === employee.departmentId);

  // Calculate salary breakdown using the new formula
  const getSalaryBreakdown = (monthlyCTC: number) => {
    const grossSalary = (monthlyCTC / 30) * 25; // Monthly CTC ÷ 30 × 25 payable days
    const basicSalary = grossSalary * 0.5; // 50% of Gross
    const hra = basicSalary * 0.5; // 50% of Basic
    const specialAllowance = grossSalary - basicSalary - hra; // Balance
    const epf = basicSalary * 0.12; // 12% of Basic
    const esic = grossSalary * 0.0075; // 0.75% of Gross
    const professionalTax = 200; // Fixed ₹200
    const totalDeductions = epf + esic + professionalTax;
    const netSalary = grossSalary - totalDeductions;
    
    return {
      monthlyCTC,
      grossSalary,
      basicSalary,
      hra,
      specialAllowance,
      epf,
      esic,
      professionalTax,
      totalDeductions,
      netSalary
    };
  };

  const salaryBreakdown = getSalaryBreakdown(employee.salary || 0);

  // Calculate leave statistics
  const approvedLeaves = leaveRequests.filter(req => req.status === 'approved').length;
  const pendingLeaves = leaveRequests.filter(req => req.status === 'pending').length;
  const rejectedLeaves = leaveRequests.filter(req => req.status === 'rejected').length;
  const totalLeaveDays = leaveRequests
    .filter(req => req.status === 'approved')
    .reduce((total, req) => {
      const start = new Date(req.startDate);
      const end = new Date(req.endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      return total + diffDays;
    }, 0);

  return (
    <AppLayout>
      <div className="flex-1 space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/payroll">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Payroll
              </Button>
            </Link>
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Employee Details</h2>
              <p className="text-muted-foreground">
                Comprehensive view of employee information, payroll, and leave records
              </p>
            </div>
          </div>
        </div>

        {/* Employee Basic Info Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={employee.photoUrl || undefined} alt={`${employee.firstName} ${employee.lastName}`} />
                <AvatarFallback className="text-lg">
                  {employee.firstName.charAt(0)}{employee.lastName.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  <h3 className="text-2xl font-semibold">{employee.firstName} {employee.lastName}</h3>
                  <Badge variant={employee.isActive ? "default" : "secondary"}>
                    {employee.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-lg">{employee.position || 'Position not set'}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center space-x-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Email</p>
                <p className="text-sm text-muted-foreground">{employee.email}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Phone</p>
                <p className="text-sm text-muted-foreground">{employee.phoneNumber || 'Not provided'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Building2 className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Department</p>
                <p className="text-sm text-muted-foreground">{department?.name || 'Not assigned'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Join Date</p>
                <p className="text-sm text-muted-foreground">
                  {employee.joinDate ? format(new Date(employee.joinDate), 'MMM dd, yyyy') : 'Not set'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for different sections */}
        <Tabs defaultValue="payroll" className="space-y-4">
          <TabsList>
            <TabsTrigger value="payroll">Payroll Details</TabsTrigger>
            <TabsTrigger value="leave">Leave Management</TabsTrigger>
            <TabsTrigger value="attendance">Attendance Records</TabsTrigger>
            <TabsTrigger value="payments">Payment History</TabsTrigger>
          </TabsList>

          {/* Payroll Tab */}
          <TabsContent value="payroll" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Monthly CTC</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">₹{salaryBreakdown.monthlyCTC.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">Total cost to company</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Gross Salary</CardTitle>
                  <Banknote className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">₹{Math.round(salaryBreakdown.grossSalary).toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">For 25 payable days</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Deductions</CardTitle>
                  <Receipt className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">₹{Math.round(salaryBreakdown.totalDeductions).toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">EPF + ESIC + Prof. Tax</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Net Salary</CardTitle>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">₹{Math.round(salaryBreakdown.netSalary).toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">Take home amount</p>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Salary Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>💰 Salary Structure & Calculation</CardTitle>
                <CardDescription>Detailed breakdown of salary components as per company policy</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Step 1: Gross Salary */}
                  <div>
                    <h4 className="font-semibold mb-2">Step 1: Gross Salary</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Monthly CTC (divided) = ₹{salaryBreakdown.monthlyCTC.toLocaleString()} ÷ 30 × 25 days = ₹{Math.round(salaryBreakdown.grossSalary).toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground">👉 (Because salary is calculated for 25 payable days out of 30 days).</p>
                  </div>

                  {/* Step 2: Earnings Breakup */}
                  <div>
                    <h4 className="font-semibold mb-3">Step 2: Earnings Breakup</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <p className="font-medium">Basic Salary (50% of Gross):</p>
                        <p className="text-sm text-muted-foreground">= 50% × ₹{Math.round(salaryBreakdown.grossSalary).toLocaleString()} = ₹{Math.round(salaryBreakdown.basicSalary).toLocaleString()}</p>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <p className="font-medium">HRA (50% of Basic):</p>
                        <p className="text-sm text-muted-foreground">= 50% × ₹{Math.round(salaryBreakdown.basicSalary).toLocaleString()} = ₹{Math.round(salaryBreakdown.hra).toLocaleString()}</p>
                      </div>
                      <div className="bg-purple-50 p-4 rounded-lg">
                        <p className="font-medium">Special Allowance (Balance):</p>
                        <p className="text-sm text-muted-foreground">= ₹{Math.round(salaryBreakdown.grossSalary).toLocaleString()} – (₹{Math.round(salaryBreakdown.basicSalary).toLocaleString()} + ₹{Math.round(salaryBreakdown.hra).toLocaleString()}) = ₹{Math.round(salaryBreakdown.specialAllowance).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="mt-3 p-3 bg-green-100 rounded-lg">
                      <p className="font-medium text-green-800">✅ Total Earnings = ₹{Math.round(salaryBreakdown.basicSalary).toLocaleString()} + ₹{Math.round(salaryBreakdown.hra).toLocaleString()} + ₹{Math.round(salaryBreakdown.specialAllowance).toLocaleString()} = ₹{Math.round(salaryBreakdown.grossSalary).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Step 3: Deductions */}
                  <div>
                    <h4 className="font-semibold mb-3">Step 3: Deductions</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-red-50 p-4 rounded-lg">
                        <p className="font-medium">EPF (12% of Basic):</p>
                        <p className="text-sm text-muted-foreground">= 12% × ₹{Math.round(salaryBreakdown.basicSalary).toLocaleString()} = ₹{Math.round(salaryBreakdown.epf).toLocaleString()}</p>
                      </div>
                      <div className="bg-orange-50 p-4 rounded-lg">
                        <p className="font-medium">ESIC (0.75% of Gross Salary):</p>
                        <p className="text-sm text-muted-foreground">= 0.75% × ₹{Math.round(salaryBreakdown.grossSalary).toLocaleString()} = ₹{Math.round(salaryBreakdown.esic).toLocaleString()}</p>
                      </div>
                      <div className="bg-yellow-50 p-4 rounded-lg">
                        <p className="font-medium">Professional Tax (Fixed):</p>
                        <p className="text-sm text-muted-foreground">= ₹{salaryBreakdown.professionalTax}</p>
                      </div>
                    </div>
                    <div className="mt-3 p-3 bg-red-100 rounded-lg">
                      <p className="font-medium text-red-800">✅ Total Deductions = ₹{Math.round(salaryBreakdown.epf).toLocaleString()} + ₹{Math.round(salaryBreakdown.esic).toLocaleString()} + ₹{salaryBreakdown.professionalTax} = ₹{Math.round(salaryBreakdown.totalDeductions).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Step 4: Net Salary */}
                  <div>
                    <h4 className="font-semibold mb-2">Step 4: Net Salary (Take Home)</h4>
                    <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200">
                      <p className="font-medium">= Gross Salary – Total Deductions</p>
                      <p className="text-sm text-muted-foreground">= ₹{Math.round(salaryBreakdown.grossSalary).toLocaleString()} – ₹{Math.round(salaryBreakdown.totalDeductions).toLocaleString()}</p>
                      <p className="text-xl font-bold text-green-600 mt-2">= ₹{Math.round(salaryBreakdown.netSalary).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Leave Tab */}
          <TabsContent value="leave" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Leave Days</CardTitle>
                  <CalendarX className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalLeaveDays}</div>
                  <p className="text-xs text-muted-foreground">This year</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Approved</CardTitle>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{approvedLeaves}</div>
                  <p className="text-xs text-muted-foreground">Leave requests</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending</CardTitle>
                  <Clock className="h-4 w-4 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">{pendingLeaves}</div>
                  <p className="text-xs text-muted-foreground">Awaiting approval</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Rejected</CardTitle>
                  <FileText className="h-4 w-4 text-red-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{rejectedLeaves}</div>
                  <p className="text-xs text-muted-foreground">Leave requests</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Leave Requests History</CardTitle>
                <CardDescription>All leave requests submitted by this employee</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Leave Type</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Days</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Applied Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaveRequests.length > 0 ? leaveRequests.map((leave) => {
                      const startDate = new Date(leave.startDate);
                      const endDate = new Date(leave.endDate);
                      const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
                      
                      return (
                        <TableRow key={leave.id}>
                          <TableCell className="font-medium">{leave.type}</TableCell>
                          <TableCell>{format(startDate, 'MMM dd, yyyy')}</TableCell>
                          <TableCell>{format(endDate, 'MMM dd, yyyy')}</TableCell>
                          <TableCell>{diffDays} days</TableCell>
                          <TableCell className="max-w-xs truncate">{leave.reason}</TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                leave.status === 'approved' ? 'default' : 
                                leave.status === 'pending' ? 'secondary' : 'destructive'
                              }
                            >
                              {leave.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {leave.createdAt ? format(new Date(leave.createdAt), 'MMM dd, yyyy') : '-'}
                          </TableCell>
                        </TableRow>
                      );
                    }) : (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground">
                          No leave requests found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Attendance Tab */}
          <TabsContent value="attendance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Attendance Records</CardTitle>
                <CardDescription>Last 10 attendance entries for this employee</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Check In</TableHead>
                      <TableHead>Check Out</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Hours Worked</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendanceRecords.length > 0 ? attendanceRecords.map((record) => {
                      const hoursWorked = record.checkInTime && record.checkOutTime
                        ? ((new Date(record.checkOutTime).getTime() - new Date(record.checkInTime).getTime()) / (1000 * 60 * 60)).toFixed(1)
                        : '-';
                        
                      return (
                        <TableRow key={record.id}>
                          <TableCell className="font-medium">
                            {record.date ? format(new Date(record.date), 'MMM dd, yyyy') : '-'}
                          </TableCell>
                          <TableCell>
                            {record.checkInTime ? format(new Date(record.checkInTime), 'HH:mm') : '-'}
                          </TableCell>
                          <TableCell>
                            {record.checkOutTime ? format(new Date(record.checkOutTime), 'HH:mm') : '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant={record.status === 'present' ? 'default' : 'secondary'}>
                              {record.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{hoursWorked} hrs</TableCell>
                        </TableRow>
                      );
                    }) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                          No attendance records found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payment History Tab */}
          <TabsContent value="payments" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Payment History</CardTitle>
                <CardDescription>Monthly salary payment records for this employee</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Payment Status</TableHead>
                      <TableHead>Payment Date</TableHead>
                      <TableHead>Payment Mode</TableHead>
                      <TableHead>Reference No</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentRecords.length > 0 ? paymentRecords.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">{payment.month}</TableCell>
                        <TableCell>₹{payment.amount.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge 
                            variant={payment.paymentStatus === 'paid' ? 'default' : 'secondary'}
                            className={payment.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}
                          >
                            {payment.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {payment.paymentDate ? format(new Date(payment.paymentDate), 'MMM dd, yyyy') : '-'}
                        </TableCell>
                        <TableCell>{payment.paymentMode || '-'}</TableCell>
                        <TableCell>{payment.referenceNo || '-'}</TableCell>
                      </TableRow>
                    )) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground">
                          No payment records found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}